// JS mirrors of the design tokens in src/app/globals.css (@theme).
// Use these only where a CSS variable or Tailwind class can't be used — WebGL /
// canvas, Next.js metadata strings, CSS mask stops, SVG geometry, and layout
// decisions made in JS.
//
// Mirrored: BACKGROUND, AMETHYST, every fixed --radius-* (RADII) and every
// --breakpoint-* (BREAKPOINTS). MASK_BLACK and the *_QUERY media queries are JS-only.
// Other --color-* tokens stay CSS-only. src/constants/__tests__/tokens.test.ts
// fails on any drift.

// ─── Colours ─────────────────────────────────────────────────────
export const BACKGROUND = '#0D1012'

// Opaque black for CSS `mask-image` gradients — masks need solid coverage,
// not a brand colour. Kept here so component files stay hex-free.
export const MASK_BLACK = '#000'

export const AMETHYST = {
  50:  '#f6f6f9',
  100: '#eeecf3',
  200: '#dedee8',
  300: '#cbc9da',
  400: '#b2adc7',
  500: '#9c95b6',
  600: '#8479a0',
  700: '#6c6284',
  800: '#5a516c',
  900: '#484257',
  950: '#2e2937',
} as const

// ─── Radii (px) ──────────────────────────────────────────────────
// For the few places JS needs a number (e.g. SVG path geometry). The demo
// phone's --radius-device* scale with the phone, so they have no fixed px.
export const RADII = {
  PILL:         8,  // --radius-pill
  INPUT:        10, // --radius-input
  BUTTON_INSET: 7,  // --radius-button-inset
  GLASS:        12, // --radius-glass
  THUMB:        6,  // --radius-thumb
} as const

// ─── Pointer ─────────────────────────────────────────────────────
// A mouse or trackpad: where the custom cursor runs (SmoothCursor, and the
// cursor: none rule in globals.css), so where demos don't go full screen,
// since a full-screen demo would cover the cursor. Also where ProjectCard uses
// its hover layout; the `mouse:` variant in globals.css and useIsTouch()
// (hooks/useIsTouch.ts) are the same test.
export const FINE_POINTER_QUERY = '(any-hover: hover) and (any-pointer: fine)'
export const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'

// ─── Breakpoints (px) ────────────────────────────────────────────
// For layout decisions made in JS rather than purely in CSS variants: the
// compact navbar, the booking modal frame, image `sizes` strings and the live
// demos. Compare with `<`, like a CSS min-width variant: `width < TAB` is
// "below tab:".
export const BREAKPOINTS = {
  MOBILE: 600,  // --breakpoint-mobile: compact navbar / two-column card grids
  TAB:    730,  // --breakpoint-tab: compact tablet / landscape phone
  MD:     810,  // --breakpoint-md: mobile↔tablet boundary (booking modal frame)
  DESK:   1088, // --breakpoint-desk: compact desktop
  LG:     1200, // --breakpoint-lg: tablet↔desktop boundary (booking modal frame)
  XL:     1440, // --breakpoint-xl
} as const
