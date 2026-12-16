'use client'

import { useEffect, useRef, useState } from 'react'
import { m, AnimatePresence } from 'motion/react'
import Copy01Icon from '@hugeicons-pro/core-duotone-rounded/Copy01Icon'
import Tick02Icon from '@hugeicons-pro/core-stroke-rounded/Tick02Icon'
import Alert02Icon from '@hugeicons-pro/core-stroke-rounded/Alert02Icon'
import { BLUR_CLEAR, BLUR_SOFT, CONFIRM_LABEL, CONFIRM_SWAP, CONFIRM_RING, CONFIRM_RING_OPACITY, INSTANT, SHIFT_12, STROKE_ERASE, STROKE_DRAW } from '@/constants/animations'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'
import Button from '@/components/buttons/Button'

const RESET_MS = 1200
// How far the ring runs out past the edge, in px.
const RING_PX = 7
const LABEL = { idle: 'Email me', copied: 'Copied' } as const

type CopyState = 'idle' | 'copied' | 'failed'

// The edge and the ring after a press.
const EDGE = { copied: 'border-primary', failed: 'border-destructive' } as const

// Copy is Duotone Rounded copy-01 (a faded back square plus a 1.5 stroke).
// Tick-02 and alert-02 stay Stroke Rounded. tick-02 is a third bigger about
// the centre, so it's as wide as the copy glyph. The copy glyph and the tick
// stay in the label's colour; the alert is error.
type GlyphPart = { d: string; fill: 'currentColor' | 'none'; stroke: 'currentColor' | 'none'; opacity?: string }

function iconParts(icon: readonly (readonly [string, { readonly d?: string | number; readonly fill?: string | number; readonly stroke?: string | number; readonly opacity?: string | number }])[]): GlyphPart[] {
  return icon.flatMap(([, attrs]) => {
    if (typeof attrs.d !== 'string') return []
    return [{
      d: attrs.d,
      fill: attrs.fill ? 'currentColor' : 'none',
      stroke: attrs.stroke ? 'currentColor' : 'none',
      ...(attrs.opacity != null ? { opacity: String(attrs.opacity) } : {}),
    }]
  })
}

function scaleAboutCenter(d: string): string {
  return d.replace(/-?\d*\.?\d+/g, (raw) => {
    const scaled = 12 + (Number(raw) - 12) * (4 / 3)
    return String(Math.round(scaled * 1000) / 1000)
  })
}

const GLYPHS = [
  { state: 'idle', tone: '', parts: iconParts(Copy01Icon) },
  { state: 'copied', tone: '', parts: iconParts(Tick02Icon).map((part) => ({ ...part, d: scaleAboutCenter(part.d) })) },
  { state: 'failed', tone: 'text-destructive', parts: iconParts(Alert02Icon) },
]

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    // No Clipboard API (an http page, an old in-app browser) or it was
    // refused: the old select-and-copy route still works in most of those.
    // Selecting the textarea takes focus, so give it back to the button.
    const active = document.activeElement as HTMLElement | null
    const area = document.createElement('textarea')
    area.value = text
    area.setAttribute('readonly', '')
    area.className = 'fixed opacity-0 pointer-events-none'
    try {
      document.body.appendChild(area)
      area.select()
      return document.execCommand('copy')
    } catch {
      return false
    } finally {
      area.remove()
      active?.focus({ preventScroll: true })
    }
  }
}

/**
 * The contact card's "Email me", beside Book a call. A press copies the
 * address (no mailto:): the label rolls to "Copied" on a blurred vertical swap,
 * the copy glyph erases along its outline and a tick draws on (the other way
 * round on reset), a brand edge fades in, a ring runs out and a polite status
 * confirms. Back to "Email me" after 1.2s. If the clipboard is blocked both
 * ways, an alert draws on and the label shows the address instead, kept until
 * the next press so it can be read (on a phone it can't be selected, so a 1.2s
 * flash would lose it). A frosted pill like the hero's "Echoes about me":
 * label and glyph centred, 16px in from both sides. The press snaps
 * (SPRING_SNAP); the confirmation after it runs slower so it can be read: the
 * label rolls at CONFIRM_LABEL, the edge fades at CONFIRM_SWAP.
 */
export default function CopyEmailButton({ email, className = '' }: { email: string; className?: string }) {
  const reduced = usePrefersReducedMotion()
  const [state, setState] = useState<CopyState>('idle')
  // A new key on every press replays the ring; the scales take it RING_PX
  // past the edge on every side, whatever the button's width.
  const [ring, setRing] = useState({ key: 0, sx: 1, sy: 1 })
  const button = useRef<HTMLButtonElement>(null)
  const timer = useRef(0)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const handleClick = async () => {
    const ok = await copyText(email)
    setState(ok ? 'copied' : 'failed')
    // Layout size (not the pressed, scaled rect), plus the 1px the ring
    // sits outside the button.
    const w = (button.current?.offsetWidth ?? 0) + 2
    const h = (button.current?.offsetHeight ?? 0) + 2
    setRing((r) => ({
      key: r.key + 1,
      sx: w ? (w + 2 * RING_PX) / w : 1,
      sy: h ? (h + 2 * RING_PX) / h : 1,
    }))
    // "Copied" resets after 1.2s; the address, after a failure, stays up.
    window.clearTimeout(timer.current)
    if (ok) timer.current = window.setTimeout(() => setState('idle'), RESET_MS)
  }

  // Reduced motion: crossfades only, no slide, blur, erase, draw or ring.
  const swap = reduced
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : {
        initial: { opacity: 0, y: SHIFT_12, filter: BLUR_SOFT },
        animate: { opacity: 1, y: 0, filter: BLUR_CLEAR },
        exit:    { opacity: 0, y: -SHIFT_12, filter: BLUR_SOFT },
      }
  // The outgoing glyph erases along its outline; the incoming one draws on
  // as the erase ends. Each glyph's group drops to opacity 0 once erased, so a
  // round cap doesn't leave a dot behind (and the copy glyph's faded square goes too).
  const shown = { pathLength: 1 }
  const gone = { pathLength: reduced ? 1 : 0 }
  const erase = reduced ? CONFIRM_SWAP : { pathLength: STROKE_ERASE, opacity: { ...INSTANT, delay: STROKE_ERASE.duration } }
  const draw = reduced ? CONFIRM_SWAP : { pathLength: STROKE_DRAW, opacity: { ...INSTANT, delay: STROKE_DRAW.delay } }

  return (
    <>
      <Button
        ref={button}
        type="button"
        onClick={handleClick}
        // Constant, and it starts with the visible label (label in name); the
        // status below says when it's copied.
        aria-label={`Email me: copy ${email}`}
        press="lift"
        variant="glass"
        className={`relative gap-2 ${className}`}
      >
        {/* The success / failure edge over the resting one. Its own layer, so
            it fades while the hover edge underneath stays instant. */}
        {(['copied', 'failed'] as const).map((s) => (
          <m.span
            key={s}
            aria-hidden="true"
            className={`absolute -inset-px rounded-control border pointer-events-none ${EDGE[s]}`}
            initial={false}
            animate={{ opacity: state === s ? 1 : 0 }}
            transition={CONFIRM_SWAP}
          />
        ))}

        {/* The ring: on the edge, then RING_PX out and gone. Scaled, so only
            transform and opacity move. */}
        {!reduced && state !== 'idle' && (
          <m.span
            key={ring.key}
            aria-hidden="true"
            className={`absolute -inset-px rounded-control border-2 pointer-events-none ${EDGE[state]}`}
            initial={{ opacity: CONFIRM_RING_OPACITY, scaleX: 1, scaleY: 1 }}
            animate={{ opacity: 0, scaleX: ring.sx, scaleY: ring.sy }}
            transition={CONFIRM_RING}
          />
        )}

        <span className="relative inline-grid overflow-hidden" aria-hidden="true">
          {/* Both labels, hidden, hold the width, so the button doesn't jump
              between "Email me" and "Copied". */}
          <span className="btn-label invisible col-start-1 row-start-1">{LABEL.idle}</span>
          <span className="btn-label invisible col-start-1 row-start-1">{LABEL.copied}</span>
          <AnimatePresence initial={false}>
            <m.span
              key={state}
              {...swap}
              transition={CONFIRM_LABEL}
              className="btn-label col-start-1 row-start-1 text-center"
            >
              {state === 'failed' ? email : LABEL[state]}
            </m.span>
          </AnimatePresence>
        </span>

        {/* All three glyphs share one 20px box. The copy glyph's faded square
            stays at 0.4; the group fades, and the strokes erase and draw. */}
        <svg
          aria-hidden="true"
          className="shrink-0"
          width={20}
          height={20}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {GLYPHS.map((g) => (
            <m.g
              key={g.state}
              className={g.tone}
              initial={false}
              animate={{ opacity: state === g.state ? 1 : 0 }}
              transition={state === g.state ? draw : erase}
            >
              {g.parts.map((part) => (
                <m.path
                  key={part.d}
                  d={part.d}
                  fill={part.fill}
                  stroke={part.stroke}
                  opacity={part.opacity}
                  initial={false}
                  animate={state === g.state ? shown : gone}
                  transition={state === g.state ? draw : erase}
                />
              ))}
            </m.g>
          ))}
        </svg>
      </Button>
      <span role="status" className="sr-only">
        {state === 'copied' ? 'Email address copied' : state === 'failed' ? `Couldn't copy it. My email is ${email}` : ''}
      </span>
    </>
  )
}
