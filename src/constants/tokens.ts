// JS mirrors of design tokens in src/app/globals.css, for the few places a
// CSS variable or Tailwind class can't reach: WebGL colour uniforms, Next.js
// metadata strings, and SVG or Motion geometry. Everywhere else, use the
// semantic classes and var(--…) names.
//
// Two layers, like the CSS. AMETHYST, INK and VIOLET are primitives: raw values,
// mirrored in full. Everything else here is a semantic token built from them.
// Components import only the semantic tokens.
// src/constants/__tests__/tokens.test.ts fails on any drift from the CSS, and
// design-tokens.test.ts fails if a component imports a primitive.

// ─── Colour primitives ───────────────────────────────────────────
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

export const INK = {
  50:  '#f3f5f6',
  400: '#95abba',
  600: '#5a6874',
  900: '#151a1e',
  925: '#121619',
  950: '#0d1012',
} as const

// The logo's violet
export const VIOLET = '#7b59d7'

// ─── Colour roles ────────────────────────────────────────────────
// --color-background: the browser theme colour and the web manifest
export const BACKGROUND = INK[950]

// The WebGL backgrounds' colour stops, in drawing order: --color-hero-door-1…7,
// --color-contact-bg-1…3 and --color-black-hole-1…7. The shaders take hex.
export const HERO_DOOR = [
  INK[950], AMETHYST[950], AMETHYST[700], VIOLET, AMETHYST[400], INK[400], AMETHYST[50],
] as const
export const CONTACT_BG = [AMETHYST[950], AMETHYST[600], AMETHYST[400]] as const
export const BLACK_HOLE = [
  INK[950], AMETHYST[950], AMETHYST[700], VIOLET, AMETHYST[400], INK[400], AMETHYST[50],
] as const

// ─── Radius roles (px) ───────────────────────────────────────────
// For geometry worked out in JS. The demo phone's --radius-device* scale with
// the phone, so they have no fixed px.
export const RADII = {
  CHIP:  8,    // --radius-chip: SmoothCursor's label
  FIELD: 10,   // --radius-field: FloatingLabelInput's SVG outline
  FULL:  9999, // the `full` keyword (rounded-full): SmoothCursor's dot. A
               // number, not a CSS keyword, so Motion can animate to and from it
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
// "below tab:". All six --breakpoint-* tokens are mirrored.
export const BREAKPOINTS = {
  MOBILE: 600,  // --breakpoint-mobile: compact navbar / two-column card grids
  TAB:    730,  // --breakpoint-tab: compact tablet / landscape phone
  MD:     810,  // --breakpoint-md: mobile↔tablet boundary (booking modal frame)
  DESK:   1088, // --breakpoint-desk: compact desktop
  LG:     1200, // --breakpoint-lg: tablet↔desktop boundary (booking modal frame)
  XL:     1440, // --breakpoint-xl
} as const
