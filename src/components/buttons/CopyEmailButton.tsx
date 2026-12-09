'use client'

import { useEffect, useRef, useState } from 'react'
import { m, AnimatePresence } from 'motion/react'
import { SPRING_SNAP, HOVER_LIFT, INSTANT, CONFIRM_SWAP, CONFIRM_RING, STROKE_ERASE, STROKE_DRAW } from '@/constants/animations'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'

const RESET_MS = 2000
// How far the ring runs out past the edge, in px.
const RING_PX = 7
const LABEL = { idle: 'Email me', copied: 'Copied' } as const

type CopyState = 'idle' | 'copied' | 'failed'

// The edge and the ring after a press.
const EDGE = { copied: 'border-brand', failed: 'border-error' } as const

// Hugeicons copy-01, tick-02 and alert-02 (stroke rounded), drawn at 1.5.
// tick-02 is a third bigger about the centre (M5 14 L8.5 17.5 L19 6.5 →
// these points), so it's as wide as the copy glyph: its own art leaves more
// room round it. The copy glyph and the tick stay in the label's colour; the
// alert is error.
const GLYPHS = [
  {
    state: 'idle',
    tone: '',
    paths: [
      'M7.5 14.5C7.5 11.2002 7.5 9.55025 8.52513 8.52513C9.55025 7.5 11.2002 7.5 14.5 7.5C17.7998 7.5 19.4497 7.5 20.4749 8.52513C21.5 9.55025 21.5 11.2002 21.5 14.5C21.5 17.7998 21.5 19.4497 20.4749 20.4749C19.4497 21.5 17.7998 21.5 14.5 21.5C11.2002 21.5 9.55025 21.5 8.52513 20.4749C7.5 19.4497 7.5 17.7998 7.5 14.5Z',
      'M7.5 16.5C6.10355 16.5 5.40533 16.5 4.84402 16.3036C3.83866 15.9518 3.0482 15.1613 2.69641 14.156C2.5 13.5947 2.5 12.8964 2.5 11.5V9.5C2.5 6.20017 2.5 4.55025 3.52513 3.52513C4.55025 2.5 6.20017 2.5 9.5 2.5H11.5C12.8964 2.5 13.5947 2.5 14.156 2.69641C15.1613 3.0482 15.9518 3.83866 16.3036 4.84402C16.5 5.40533 16.5 6.10355 16.5 7.5',
    ],
  },
  {
    state: 'copied',
    tone: '',
    paths: ['M2.667 14.667L7.333 19.333L21.333 4.667'],
  },
  {
    state: 'failed',
    tone: 'text-error',
    paths: [
      'M13.9248 21H10.0752C5.44476 21 3.12955 21 2.27636 19.4939C1.42317 17.9879 2.60736 15.9914 4.97574 11.9985L6.90057 8.75333C9.17559 4.91778 10.3131 3 12 3C13.6869 3 14.8244 4.91777 17.0994 8.75332L19.0243 11.9985C21.3926 15.9914 22.5768 17.9879 21.7236 19.4939C20.8704 21 18.5552 21 13.9248 21Z',
      'M12 9V13',
      'M12.125 16.75H12M12.25 16.75C12.25 16.8881 12.1381 17 12 17C11.8619 17 11.75 16.8881 11.75 16.75C11.75 16.6119 11.8619 16.5 12 16.5C12.1381 16.5 12.25 16.6119 12.25 16.75Z',
    ],
  },
] as const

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
 * confirms. Back to "Email me" after 2s. If the clipboard is blocked both
 * ways, an alert draws on and the label shows the address instead, kept until
 * the next press so it can be read (on a phone it can't be selected, so a 2s
 * flash would lose it). A frosted pill like the hero's "Echoes about me":
 * label and glyph centred, 16px in from both sides. The press snaps
 * (SPRING_SNAP); the confirmation after it runs at CONFIRM_SWAP so it can be
 * read.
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
    // "Copied" resets after 2s; the address, after a failure, stays up.
    window.clearTimeout(timer.current)
    if (ok) timer.current = window.setTimeout(() => setState('idle'), RESET_MS)
  }

  // Reduced motion: crossfades only, no slide, blur, erase, draw or ring.
  const swap = reduced
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : {
        initial: { opacity: 0, y: 14, filter: 'blur(4px)' },
        animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
        exit:    { opacity: 0, y: -14, filter: 'blur(4px)' },
      }
  // The outgoing glyph erases along its outline; the incoming one draws on
  // as the erase ends. Each path drops to opacity 0 once erased, so a round
  // cap doesn't leave a dot behind.
  const shown = { pathLength: 1, opacity: 1 }
  const gone = { pathLength: reduced ? 1 : 0, opacity: 0 }
  const erase = reduced ? CONFIRM_SWAP : { pathLength: STROKE_ERASE, opacity: { duration: 0, delay: STROKE_ERASE.duration } }
  const draw = reduced ? CONFIRM_SWAP : { pathLength: STROKE_DRAW, opacity: { duration: 0, delay: STROKE_DRAW.delay } }

  return (
    <>
      <m.button
        ref={button}
        type="button"
        onClick={handleClick}
        // Constant, and it starts with the visible label (label in name); the
        // status below says when it's copied.
        aria-label={`Email me: copy ${email}`}
        whileHover={{
          ...HOVER_LIFT,
          borderColor: 'var(--color-border-hover)',
          // Instant in and out (hover restraint, design.md).
          transition: { ...INSTANT, out: true },
        }}
        whileTap={{
          scale: 0.97,
          // Press and release both snap.
          transition: { ...SPRING_SNAP, out: true },
        }}
        className={`relative inline-flex items-center justify-center gap-2 h-11 px-4 rounded-control border border-glass-border bg-surface-blur text-text-primary backdrop-blur-md ${className}`}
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
            initial={{ opacity: 0.7, scaleX: 1, scaleY: 1 }}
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
              transition={CONFIRM_SWAP}
              className="btn-label col-start-1 row-start-1 text-center"
            >
              {state === 'failed' ? email : LABEL[state]}
            </m.span>
          </AnimatePresence>
        </span>

        {/* Just the stroke: no fill, no background. All three glyphs share
            one 20px box; the state's glyph is drawn, the others erased. */}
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
            <g key={g.state} className={g.tone}>
              {g.paths.map((d) => (
                <m.path
                  key={d}
                  d={d}
                  initial={false}
                  animate={state === g.state ? shown : gone}
                  transition={state === g.state ? draw : erase}
                />
              ))}
            </g>
          ))}
        </svg>
      </m.button>
      <span role="status" className="sr-only">
        {state === 'copied' ? 'Email address copied' : state === 'failed' ? `Couldn't copy it. My email is ${email}` : ''}
      </span>
    </>
  )
}
