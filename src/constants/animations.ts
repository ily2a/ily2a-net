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

// TextReveal word spring.
export const textRevealSpring = (delay: number): Transition =>
  ({ type: 'spring', stiffness: 400, damping: 40, mass: 1, delay })
export const TEXT_REVEAL_STAGGER = 0.06 // seconds between words

// A card or section rising into place (fadeUp, the password card), and a
// small glyph popping in (the password gate's success tick).
export const SPRING_RISE: Transition = { type: 'spring', stiffness: 260, damping: 24 }
export const SPRING_POP: Transition  = { type: 'spring', stiffness: 300, damping: 20 }

// Custom easing curve — stronger than the built-in CSS/Motion easings.
// EASE_OUT is the canonical UI-entrance curve (starts fast, settles smoothly).
// CSS mirrors it as --ease-out-strong (globals.css); a test keeps them equal.
export const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1]

// ─── Tweens, named by job (all EASE_OUT unless noted) ─────────
// Form field: the floating label and the outline's notch move together.
export const FIELD_MORPH      = { duration: 0.2,  ease: EASE_OUT }
// Pointer glow: GlassGlow, and ContactButton's edge layers, sweep and ripple.
export const GLOW_FADE        = { duration: 0.3,  ease: EASE_OUT }
// Project card hover: the overlay, then the content rising after it, and
// the hover image.
export const HOVER_FADE       = { duration: 0.2,  ease: EASE_OUT }
export const HOVER_RISE       = { duration: 0.2,  ease: EASE_OUT, delay: 0.1 }
export const HOVER_IMAGE_FADE = { duration: 0.3,  ease: EASE_OUT }
// The hero's preview cards (GitHub, the library): opens, and closes a little faster.
export const POPOVER_IN       = { duration: 0.2,  ease: EASE_OUT }
export const POPOVER_OUT      = { duration: 0.12, ease: EASE_OUT }
// GitHub contributions: the total counts up; each cell pops in, the first
// at `start`, the rest spread over `span` seconds, a week at a time, so all
// have started by 0.3s (a list is in within ~300ms, Motion rules).
export const COUNT_UP         = { duration: 0.8,  ease: EASE_OUT }
export const CELL_POP         = { duration: 0.25, ease: EASE_OUT }
export const CELL_WAVE        = { start: 0.1, span: 0.2 }
// Library card: drawn components turn real one by one, the first at `start`,
// the next every `step`; a part that moves (a thumb, a tick) follows its fill
// by `late`.
export const BLUEPRINT_REAL   = { duration: 0.35, ease: EASE_OUT }
export const BLUEPRINT_WAVE   = { start: 0.3, step: 0.14, late: 0.08 }
// Then they keep being used, one every `step`, after a pause of `start`.
export const BLUEPRINT_PLAY   = { start: 1, step: 0.6 }
// Hero background: the gradient placeholder gives way once the canvas draws
// its first frame.
export const HERO_BG_REVEAL   = { duration: 0.24, ease: EASE_OUT }
// Live demos: the phone fading into full screen; the frame after a device switch.
export const FULLSCREEN_FADE  = { duration: 0.2,  ease: EASE_OUT }
export const DEVICE_SWITCH    = { duration: 0.35, ease: EASE_OUT }

// The booking dialog opens on SPRING_SNAP and closes quicker, on this.
export const DIALOG_OUT       = { duration: 0.12, ease: EASE_OUT }

// ─── Waiting ──────────────────────────────────────────────────
// A busy sign (the booking spinner, "Checking…") shows only once the work has
// taken SPINNER_WAIT_MS, so quick work never shows one, and then stays at
// least SPINNER_HOLD_MS, so it never flashes: the result waits for it.
export const SPINNER_WAIT_MS = 300
export const SPINNER_HOLD_MS = 500

// ─── Password gate ────────────────────────────────────────────
export const GATE_RISE   = { ...SPRING_RISE, delay: 0.05 }     // the card rises in
export const GATE_SHAKE  = { duration: 0.5, ease: EASE_OUT }  // the lock shakes on a wrong password
export const GATE_TICK   = { duration: 0.4, ease: EASE_OUT }  // the success tick draws on
export const GATE_SWAP   = { duration: 0.2 }                  // lock ⇄ error lock, and its colour: Motion's default ease
export const GATE_HOLD_MS = 800                               // the tick holds this long before the gate leaves
export const GATE_EXIT   = { duration: 0.4, ease: EASE_OUT }  // the gate fades out

// ─── Motion distances (px): a 4px scale, like spacing ─────────
// How far an entrance starts from where it lands.
export const SHIFT_8  = 8  // a TextReveal word, the live-demo frame, a hero preview card's nudge
export const SHIFT_12 = 12 // cards (grid stagger, project card hover), Back to top, the "Copied" label roll
export const SHIFT_16 = 16 // fadeUp sections
export const SHIFT_20 = 20 // the password card
// The library card's drawn switch and slider: how far their thumbs travel, in
// the drawing's own units (it scales with the card), so not on the 4px scale.
export const BLUEPRINT_SWITCH_X = 20
export const BLUEPRINT_SLIDER_X = { near: 72, far: 168 }
// Off the scale on purpose: the navbar starts below the screen's bottom edge,
// and the lock's shake is one decaying pattern.
export const NAV_HIDDEN_Y = 150
export const SHAKE_X = [0, -8, 8, -6, 6, -3, 3, 0]

// ─── Motion sizes (scale), named by job ───────────────────────
export const PRESS_SCALE        = 0.97 // a pressed button or touch card
export const CURSOR_PRESS_SCALE = 0.96 // the custom cursor while clicking
export const POPOVER_SCALE      = 0.97 // a hero preview card opens from here
export const BLUEPRINT_PRESS_SCALE = 0.95 // the library card's small drawn button, pressed: no press goes below 0.95
export const DIALOG_SCALE       = 0.98 // the booking dialog opens from and closes to here
export const HERO_CTA_SCALE     = 0.5  // the hero buttons grow in from half size
export const CURSOR_LABEL_SCALE = 0.25 // the cursor's label pops from a quarter
export const CELL_SCALE         = 0.6  // each contribution cell pops in from here
export const FIELD_LABEL_SCALE  = 0.8  // a floated field label; the outline's notch measures it too
export const GATE_TICK_SCALE    = 0.5  // the success tick pops in from half
export const GATE_SWAP_SCALE    = 0.8  // lock ⇄ error lock ⇄ tick swap through this size
// ContactButton's tap ripple: grows from 0.4× to 4× while it fades out.
export const RIPPLE_FROM = { scale: 0.4, opacity: 0.35 }
export const RIPPLE_TO   = { scale: 4,   opacity: 0 }

// ─── Motion opacities, named by job ───────────────────────────
export const LINK_HOVER_OPACITY   = 0.75 // a text link's label under the pointer
export const CONFIRM_RING_OPACITY = 0.7  // the "Copied" ring as it starts to run out

// ─── Motion blur (filter keyframes; px, since Motion interpolates the string) ──
export const BLUR_SOFT   = 'blur(4px)' // a label or cursor tag swapping in/out
export const BLUR_REVEAL = 'blur(6px)' // a TextReveal word before it lands
export const BLUR_CLEAR  = 'blur(0px)'

// Confirmation after a press ("Email me" → "Copied"): a state change, not press
// feedback, so it runs slower than SPRING_SNAP, long enough to be read. The
// press itself still snaps. CONFIRM_SWAP fades the brand edge in;
// CONFIRM_RING is the ring that runs out after it.
export const CONFIRM_SWAP: Transition = { duration: 0.45, ease: EASE_OUT }
export const CONFIRM_RING: Transition = { duration: 0.9,  ease: EASE_OUT }

// The label rolling to "Copied" and back: longer, and on a softer curve.
// EASE_OUT front-loads so hard that 90% of the roll landed in the first
// 160ms and it read as a blink; EASE_OUT_SOFT (the plain cubic ease-out)
// gets there at about 330ms.
export const EASE_OUT_SOFT: [number, number, number, number] = [0.33, 1, 0.68, 1]
export const CONFIRM_LABEL: Transition = { duration: 0.6, ease: EASE_OUT_SOFT }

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
// The statement's last unit ("dark side") starts at 1.08s and has settled by ≈ 1.4s.
export const HERO_BUTTON_DELAY   = 1.4  // CTA buttons appear as the statement settles
export const HERO_NAV_DELAY      = 1.8  // navbar slides up just after buttons

// Scroll-entrance trigger: play once, when the element is 80px inside the viewport.
export const VIEWPORT_ONCE = { once: true, margin: '-80px' } as const

// Grid stagger for card lists entering on scroll (Craft + Capabilities).
// Parent goes on the grid, child on each card. Cards start STAGGER_STEP apart,
// closer in a long grid, so the last one has started by STAGGER_SPAN: a list
// is in within ~300ms (design.md › Motion rules).
const STAGGER_STEP = 0.05
const STAGGER_SPAN = 0.3
export const STAGGER_PARENT: Variants = {
  hidden: { opacity: 1 },
  show:   {
    opacity: 1,
    transition: {
      delayChildren: (i: number, total: number) =>
        STAGGER_STEP + i * Math.min(STAGGER_STEP, (STAGGER_SPAN - STAGGER_STEP) / Math.max(1, total - 1)),
    },
  },
}
export const STAGGER_CHILD: Variants = {
  hidden: { opacity: 0, y: SHIFT_12 },
  show:   { opacity: 1, y: 0, transition: { duration: 0.3, ease: EASE_OUT } },
}

// Scroll-triggered section entrance — pass a delay (seconds) for staggered children.
export const fadeUp = (delay = 0): MotionProps => ({
  initial:     { opacity: 0, y: SHIFT_16 },
  whileInView: { opacity: 1, y: 0 },
  viewport:    VIEWPORT_ONCE,
  transition:  { ...SPRING_RISE, delay },
})
