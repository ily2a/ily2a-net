// Shared Motion spring configs
// SPRING_SNAP   — press feedback and text-link fades, Apple-style (control hover is INSTANT)
// SPRING_CURSOR — custom cursor follow; tight tracking with a hint of ease
// SPRING_ENTRANCE — hero element entrance (slow, weighted)
// SPRING_NAV    — navbar slide-up entrance

import type { Transition, MotionProps, Variants } from 'motion/react'

export const SPRING_SNAP: Transition     = { type: 'spring', duration: 0.18, bounce: 0 }
export const SPRING_CURSOR               = { damping: 45, stiffness: 1000, mass: 0.35, restDelta: 0.001 }
export const SPRING_ENTRANCE: Transition = { type: 'spring', stiffness: 120,  damping: 30,  mass: 1 }
export const SPRING_NAV: Transition      = { type: 'spring', stiffness: 120,  damping: 20,  mass: 1.5 }

// Instant state change — hover/default swaps that shouldn't inherit a spring.
export const INSTANT: Transition = { duration: 0 }

// TextReveal word spring. Damping is looser when the word also scales in.
export const textRevealSpring = (scaled: boolean, delay: number): Transition =>
  ({ type: 'spring', stiffness: 400, damping: scaled ? 30 : 40, mass: 1, delay })

// Custom easing curve — stronger than the built-in CSS/Motion easings.
// EASE_OUT is the canonical UI-entrance curve (starts fast, settles smoothly).
export const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1]

// Confirmation after a press ("Email me" → "Copied"): a state change, not press
// feedback, so it runs slower than SPRING_SNAP, long enough to be read. The
// press itself still snaps. CONFIRM_RING is the ring that runs out after it.
export const CONFIRM_SWAP: Transition = { duration: 0.45, ease: EASE_OUT }
export const CONFIRM_RING: Transition = { duration: 0.9,  ease: EASE_OUT }

// Swapping one stroked glyph for another (CopyEmailButton's copy → tick):
// the old one erases along its outline (pathLength 1 → 0, easing in), then
// the new one draws on (0 → 1, EASE_OUT) as the erase ends.
export const EASE_IN: [number, number, number, number] = [0.55, 0, 1, 0.45]
export const STROKE_ERASE = { duration: 0.22, ease: EASE_IN }
export const STROKE_DRAW  = { duration: 0.32, ease: EASE_OUT, delay: 0.2 }

// Programmatic page scroll (navbar, ToC, Back to top, ?scrollTo= deep links).
// Longer and softer than UI feedback because it moves the whole page.
export const EASE_SCROLL: [number, number, number, number] = [0.32, 0.72, 0, 1]
export const SCROLL_DURATION = 0.8 // seconds

// Shared micro-lift for button hover — 1px rise gives a tactile hint without
// disturbing layout. Kept as `{ y }` (Motion value channel) rather
// than a literal `transform` string: the full-string form composites on the
// GPU but overrides any concurrent `scale`/`y`/`x` value channels (entrance
// animations, whileTap), leaving buttons stuck at the wrong size.
export const HOVER_LIFT = { y: -1 }

// Coordinated entrance delays (seconds) — timed relative to TextReveal sequence.
// TextReveal animates word-by-word at 0.06s/word.
// The statement (24 words) starts at 0; its last word starts at 1.38s and has
// settled by ≈ 2.0s.
export const HERO_BUTTON_DELAY   = 2.0  // CTA buttons appear as the statement settles
export const HERO_NAV_DELAY      = 2.4  // navbar slides up just after buttons

// Scroll-entrance trigger: play once, when the element is 80px inside the viewport.
export const VIEWPORT_ONCE = { once: true, margin: '-80px' } as const

// Grid stagger for card lists entering on scroll (Craft + Capabilities).
// Parent goes on the grid, child on each card.
export const STAGGER_PARENT: Variants = {
  hidden: { opacity: 1 },
  show:   { opacity: 1, transition: { staggerChildren: 0.05, delayChildren: 0.05 } },
}
export const STAGGER_CHILD: Variants = {
  hidden: { opacity: 0, y: 12 },
  show:   { opacity: 1, y: 0, transition: { duration: 0.3, ease: EASE_OUT } },
}

// Scroll-triggered section entrance — pass a delay (seconds) for staggered children.
export const fadeUp = (delay = 0): MotionProps => ({
  initial:     { opacity: 0, y: 16 },
  whileInView: { opacity: 1, y: 0 },
  viewport:    VIEWPORT_ONCE,
  transition:  { type: 'spring', stiffness: 260, damping: 24, delay },
})
