import { createHmac } from 'crypto'
import { revalidateTag } from 'next/cache'
import { getClientIp, timingSafeStringEqual, createRateLimiter } from '@/lib/route-security'

// POST /api/revalidate
// Called by a Sanity webhook on document publish/unpublish. Sanity signs each
// delivery with the webhook's Secret, which must equal SANITY_WEBHOOK_SECRET in
// env. Only a signature travels, never the secret, so a recorded request can't
// later be turned into a working key (by a quantum computer or anything else).

// Pre-auth IP throttle — bounds brute-force attempts against the secret before
// the timing-safe compare runs. Must sit ABOVE the post-auth quota below (60/hr):
// Sanity webhooks all arrive from one egress IP, so a tighter pre-auth cap would
// make the post-auth budget unreachable and 429 a busy editing session before
// the secret is even checked.
const isPreAuthRateLimited = createRateLimiter({ limit: 120, windowMs: 60 * 60 * 1000 })

// Post-auth quota — prevents a leaked secret from draining Next.js cache and
// exhausting Sanity API rate limits. Keyed on a fixed string so Sanity's egress
// IP pool doesn't share a bucket with attackers.
const isRateLimited = createRateLimiter({ limit: 60, windowMs: 60 * 60 * 1000 })
const RATE_LIMIT_KEY = 'sanity-webhook'

// Sanity's signature header: `t=<unix ms>,v1=<base64url HMAC-SHA256 of "<t>.<raw body>">`,
// the same scheme as Stripe's (https://www.sanity.io/docs/content-lake/webhooks#secret).
const SIGNATURE_HEADER = 'sanity-webhook-signature'
const SIGNATURE_PATTERN = /^t=(\d+)[, ]+v1=([^, ]+)$/

// Sanity retries a failed delivery twice, 30 s apart. Five minutes covers those
// retries plus clock skew, and stops a captured request being replayed later.
const MAX_SIGNATURE_AGE_MS = 5 * 60 * 1000

// The payload is the webhook's projection (the whole document if none is set),
// so allow a generous size, but cap it before hashing.
const MAX_BODY_CHARS = 1_000_000

function isValidSignature(header: string, body: string, secret: string): boolean {
  const match = header.trim().match(SIGNATURE_PATTERN)
  if (!match) return false
  const timestamp = Number(match[1])
  if (!Number.isSafeInteger(timestamp) || Math.abs(Date.now() - timestamp) > MAX_SIGNATURE_AGE_MS) return false
  const expected = createHmac('sha256', secret).update(`${timestamp}.${body}`).digest('base64url')
  return timingSafeStringEqual(match[2], expected)
}

export async function POST(request: Request) {
  if (isPreAuthRateLimited(getClientIp(request))) {
    return Response.json({ error: 'Too many requests' }, { status: 429 })
  }

  const secret = process.env.SANITY_WEBHOOK_SECRET
  // Treat misconfiguration the same as a bad signature externally — don't leak
  // server state to unauthenticated callers. Log to the server only.
  if (!secret) {
    console.error('[/api/revalidate] SANITY_WEBHOOK_SECRET is not set')
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const signature = request.headers.get(SIGNATURE_HEADER)
  if (!signature) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let body: string
  try {
    body = await request.text()
  } catch {
    return Response.json({ error: 'Bad request' }, { status: 400 })
  }
  if (body.length > MAX_BODY_CHARS) {
    return Response.json({ error: 'Payload too large' }, { status: 413 })
  }

  if (!isValidSignature(signature, body, secret)) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  if (isRateLimited(RATE_LIMIT_KEY)) {
    return Response.json({ error: 'Too many requests' }, { status: 429 })
  }

  try {
    // Next 16 deprecated single-arg revalidateTag and its own runtime warning
    // tells callers to pass "max" (the full-purge profile) — which is exactly
    // this webhook's intent: invalidate every entry tagged 'sanity'.
    revalidateTag('sanity', 'max')
  } catch (err) {
    console.error('[/api/revalidate] revalidateTag threw:', err)
    return Response.json({ error: 'Revalidation failed' }, { status: 500 })
  }

  return Response.json({ revalidated: true, at: new Date().toISOString() })
}
