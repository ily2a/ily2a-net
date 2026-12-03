import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
// Sanity's own signer (installed with next-sanity), so these tests prove the
// route accepts exactly what Sanity sends rather than a re-implementation of it.
import { encodeSignatureHeader } from '@sanity/webhook'

const revalidateTagMock = vi.hoisted(() => vi.fn())
vi.mock('next/cache', () => ({ revalidateTag: revalidateTagMock }))

const { POST } = await import('@/app/api/revalidate/route')

const SECRET = 'webhook-secret'
const BODY = JSON.stringify({ _id: 'caseStudy-1', _type: 'caseStudy', title: 'Ünïcode — ok' })

function sign(body = BODY, { secret = SECRET, timestamp = Date.now() } = {}): Promise<string> {
  return encodeSignatureHeader(body, timestamp, secret)
}

let ipCounter = 0
function makeReq({ body = BODY, headers = {}, ip }: { body?: string; headers?: Record<string, string>; ip?: string } = {}): Request {
  const all: Record<string, string> = { 'x-real-ip': ip ?? `10.2.0.${++ipCounter}`, ...headers }
  return {
    headers: { get: (k: string) => (k in all ? all[k] : null) },
    text: async () => body,
  } as unknown as Request
}

async function signedReq(opts: { body?: string; secret?: string; timestamp?: number; ip?: string } = {}): Promise<Request> {
  const body = opts.body ?? BODY
  const signature = await sign(body, { secret: opts.secret, timestamp: opts.timestamp })
  return makeReq({ body, headers: { 'sanity-webhook-signature': signature }, ip: opts.ip })
}

beforeEach(() => {
  revalidateTagMock.mockReset()
  vi.stubEnv('SANITY_WEBHOOK_SECRET', SECRET)
})
afterEach(() => vi.unstubAllEnvs())

describe('POST /api/revalidate', () => {
  it('revalidates a request signed by Sanity', async () => {
    const res = await POST(await signedReq())
    expect(res.status).toBe(200)
    await expect(res.json()).resolves.toMatchObject({ revalidated: true })
    // 'max' is the full-purge cache-life profile Next 16 requires as the second
    // arg (single-arg form is deprecated).
    expect(revalidateTagMock).toHaveBeenCalledWith('sanity', 'max')
  })

  it('returns 401 when the signature header is missing', async () => {
    const res = await POST(makeReq())
    expect(res.status).toBe(401)
    expect(revalidateTagMock).not.toHaveBeenCalled()
  })

  it('no longer accepts the old plain-secret header', async () => {
    const res = await POST(makeReq({ headers: { 'x-sanity-webhook-secret': SECRET } }))
    expect(res.status).toBe(401)
    expect(revalidateTagMock).not.toHaveBeenCalled()
  })

  it('returns 401 for a signature made with another secret', async () => {
    const res = await POST(await signedReq({ secret: 'not-the-secret' }))
    expect(res.status).toBe(401)
    expect(revalidateTagMock).not.toHaveBeenCalled()
  })

  it('returns 401 when the body was changed after signing', async () => {
    const signature = await sign(BODY)
    const res = await POST(makeReq({ body: BODY.replace('caseStudy-1', 'caseStudy-2'), headers: { 'sanity-webhook-signature': signature } }))
    expect(res.status).toBe(401)
  })

  it('returns 401 for a malformed signature header', async () => {
    const res = await POST(makeReq({ headers: { 'sanity-webhook-signature': 'v1=abc' } }))
    expect(res.status).toBe(401)
  })

  it('returns 401 for a signature older than 5 minutes (replay)', async () => {
    const res = await POST(await signedReq({ timestamp: Date.now() - 6 * 60 * 1000 }))
    expect(res.status).toBe(401)
  })

  it('accepts a signature within the retry window', async () => {
    // Sanity retries twice, 30 s apart.
    const res = await POST(await signedReq({ timestamp: Date.now() - 60 * 1000 }))
    expect(res.status).toBe(200)
  })

  it('returns 401 (not 500) when the env secret is unset', async () => {
    vi.stubEnv('SANITY_WEBHOOK_SECRET', '')
    const res = await POST(await signedReq())
    expect(res.status).toBe(401)
  })

  it('returns 413 for an oversized body', async () => {
    const res = await POST(await signedReq({ body: 'x'.repeat(1_000_001) }))
    expect(res.status).toBe(413)
    expect(revalidateTagMock).not.toHaveBeenCalled()
  })

  it('returns 500 when revalidateTag throws', async () => {
    revalidateTagMock.mockImplementationOnce(() => { throw new Error('cache boom') })
    const res = await POST(await signedReq())
    expect(res.status).toBe(500)
    await expect(res.json()).resolves.toEqual({ error: 'Revalidation failed' })
  })

  it('pre-auth rate-limits after 120 requests from the same IP', async () => {
    const ip = '192.0.2.9'
    for (let i = 0; i < 120; i++) {
      const res = await POST(await signedReq({ secret: 'wrong', ip }))
      expect(res.status).not.toBe(429)
    }
    const blocked = await POST(await signedReq({ secret: 'wrong', ip }))
    expect(blocked.status).toBe(429)
  })

  it('post-auth quota returns 429 after 60 authenticated requests (leaked-secret guard)', async () => {
    // The post-auth limiter is keyed on a fixed string and is a module singleton,
    // so import a fresh copy to isolate its counter from the other tests. Use
    // varying IPs so the pre-auth (120/IP) limiter never trips first.
    vi.resetModules()
    const { POST: FreshPOST } = await import('@/app/api/revalidate/route')
    for (let i = 0; i < 60; i++) {
      const res = await FreshPOST(await signedReq())
      expect(res.status).toBe(200)
    }
    const blocked = await FreshPOST(await signedReq())
    expect(blocked.status).toBe(429)
    await expect(blocked.json()).resolves.toEqual({ error: 'Too many requests' })
  })
})
