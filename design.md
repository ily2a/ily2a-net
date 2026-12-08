---
name: ily2a-design-system
description: "Design system for ily2a.net, Ily Ameur's portfolio: tokens, type, spacing, glass, motion, interaction, component states and sizes, layering, accessibility, voice and copy. Read it before changing any UI, styling, animation or visitor-facing copy. Live demos (src/demos/<id>/) keep their own brands' designs."
---

# Design System — ily2a.net

The design language for Ily Ameur's portfolio. A dark, glass-and-amethyst
aesthetic with weighted spring motion. Every rule here is enforced in code via
Tailwind v4 `@theme` tokens (`src/app/globals.css`), shared Motion configs
(`src/constants/animations.ts`), and JS mirrors of the palette, radii and
breakpoints for non-CSS contexts (`src/constants/tokens.ts`).

## Where to look

| Task | Go to |
|---|---|
| Picking or adding a colour | [Core tokens](#core-tokens); the brand ramp is under [Color](#color) |
| Setting text size, weight or line height | [Typography](#typography) |
| Spacing, widths, corners, breakpoints | [Spacing, Radius & Breakpoints](#spacing-radius--breakpoints) |
| Making a card, panel, blur or shadow | [Glass Surfaces](#glass-surfaces) |
| Animating anything | [Non-Negotiable Standards](#non-negotiable-standards) rule 1, then [Motion](#motion) |
| Adding a button | [Interaction Patterns](#interaction-patterns) › Buttons |
| A component's states, size or anatomy | [Components](#components) |
| Matching the Pencil design file | [Design file](#design-file) |
| Anything that only happens on hover | [Hover vs touch layouts](#hover-vs-touch-layouts) |
| Putting something fixed or on top | [Layering](#layering-z-index) |
| Focus, reduced motion, screen readers | [Accessibility](#accessibility) |
| A shader background | [WebGL Backgrounds](#webgl-backgrounds) |
| Writing UI or case-study copy | [Voice & Copy](#voice--copy) |
| Checking what not to do | [Don'ts](#donts) |
| Shipping | [Before you ship](#before-you-ship) |

No section covers it? The existing component for that pattern is the spec:
match it rather than inventing a parallel one.

## Non-Negotiable Standards

These three are hard rules. Audit every UI change against them before shipping:

1. **Motion for all animation.** Use `m.*` elements, variants, and the
   `animate()` utility from `motion/react`. No raw CSS transitions for interactive
   states. Sanctioned CSS exceptions (only these):
   - `.gradient-button` — `background-position` sweep across a multi-stop
     gradient, plus the paired `color` change on the same hover/active. Pure CSS
     expresses the gradient interpolation cleaner than a JS driver.
   - `Logo` state SVGs — `opacity` crossfade (`80ms`). Nesting `m.div` inside
     the logo `m.button` breaks Motion gesture detection on mobile, so CSS stays.
   - Non-interactive loading chrome — `.skeleton` (`animate-pulse`) and
     `.booking-spinner` (`animate-spin`), both gated on `prefers-reduced-motion`.
2. **Design tokens for all color.** Reference `var(--color-*)` or the Tailwind
   token classes (`text-brand`, `bg-surface`, `text-error`, …). No hardcoded hex
   in component code. The only hex lives in `tokens.ts`, and only for contexts CSS
   variables can't reach (WebGL shader uniforms, build-time metadata strings,
   CSS `mask-image` stops via `MASK_BLACK`).
3. **Tailwind for all styling.** Inline `style` only when Tailwind can't express
   it — dynamic CSS vars (`--mx`/`--my`), conic/linear gradients, computed values.

### Motion: import `m`, not `motion`

The app wraps everything in `<LazyMotion features={domAnimation}>`
(`MotionProvider.tsx`). Consequences:

- Import `m` from `motion/react`; use `m.div`, `m.button`, etc. Importing
  `motion` re-bundles the full feature set and defeats the optimization.
- Wrap custom components with `m.create(Component)` (e.g. `m.create(Link)`), not
  `motion(Component)`.
- `AnimatePresence`, `useSpring`, `animate`, `MotionConfig` import normally.
- Only `domAnimation` features are available: animations, variants,
  exit/AnimatePresence, hover/tap/focus gestures. **No `layout`/`layoutId`/`drag`**
  — those need `domMax`.
- `MotionConfig reducedMotion="user"` is set globally, so every animation already
  respects the OS preference.
- Not `strict` mode on purpose: the embedded Sanity Studio renders full `motion`
  inside this tree.

---

## Color

Dark theme only. Amethyst is the single brand hue.

### Brand palette — `amethyst-*`

| Token | Hex | Token | Hex |
|---|---|---|---|
| `amethyst-50`  | `#f6f6f9` | `amethyst-500` | `#9c95b6` |
| `amethyst-100` | `#eeecf3` | `amethyst-600` | `#8479a0` |
| `amethyst-200` | `#dedee8` | `amethyst-700` | `#6c6284` |
| `amethyst-300` | `#cbc9da` | `amethyst-800` | `#5a516c` |
| `amethyst-400` | `#b2adc7` | `amethyst-900` | `#484257` |
|                |           | `amethyst-950` | `#2e2937` |

`--color-brand` = `amethyst-400`. Filled CTAs use `amethyst-400` (default) or
`amethyst-700` (dark) backgrounds with `amethyst-950`/`amethyst-100` text. The
floating `BackToTop` button is the one darker fill: `amethyst-900` with
`amethyst-100` text. Two buttons take a gradient fill. "Book a call"
(`BookingButton`) runs `amethyst-100` → `amethyst-400` top to bottom, with
`amethyst-950` text. The password gate's "Unlock case study" uses
`.gradient-button`: a left-to-right ramp, `amethyst-100` 0% → `300` 20% →
`500` 40% → `700` 70% → `950` 100%, mirrored back out to `100` at 200% and
painted at `background-size: 200%`. On hover (mouse or trackpad only)
`background-position` slides 0% → 100% over 220ms, bringing the mirrored half
(dark on the left) into view, and the `amethyst-950` text turns `text-primary`
over 160ms, both on the `EASE_OUT` curve.

### Core tokens

| Token | Value | Use |
|---|---|---|
| `background` | `#0D1012` | Page background; also `themeColor` and the web app manifest colours (`src/app/manifest.ts`) |
| `surface` | `#151A1E` | Cards, raised panels, skeletons |
| `surface-blur` | `rgba(21,26,30,.50)` | Translucent surface over media |
| `text-primary` | `#F3F5F6` | Body and headings |
| `text-secondary` | `#95ABBA` | Supporting copy |
| `text-subtle` | `#5A6874` | De-emphasized / disabled |
| `error` | `#FF2244` | Validation, error states |
| `success` | `#4ade80` | Success states |
| `spotlight` | `rgba(255,255,255,.3)` | Cursor radial glow |
| `glass-bg` | `rgba(255,255,255,.04)` | Glass card fill |
| `glass-border` | `rgba(255,255,255,.08)` | Glass card edge |
| `border-hover` | `rgba(255,255,255,.25)` | Hover edge |
| `image-outline` | `rgba(255,255,255,.10)` | 1px inset edge ring on images (`.img-outline`) |
| `scrollbar` / `scrollbar-hover` | `rgba(255,255,255,.10)` / `.15` | Scrollbar thumb |
| `glass-highlight` / `glass-shade` | `rgba(255,255,255,.12)` / `rgba(0,0,0,.20)` | Inset edges of `--shadow-glass-card` |
| `scrim` | `rgba(0,0,0,.7)` | Project-card bottom fade |
| `clear` | `rgba(0,0,0,0)` | See-through value for Motion color animations (Motion can't animate `transparent`) |
| `input-bg` | `color-mix(surface 60%, background)` | Form-field fill (`FloatingLabelInput`) |
| `cap-spotlight` | `color-mix(amethyst-400 13%, transparent)` | Capability-card cursor glow |
| `shadow` / `shadow-deep` / `shadow-strong` | `rgba(0,0,0,.25)` / `.30` / `.40` | Elevation (`shadow-deep` is the glass-card drop) |

---

## Typography

Self-hosted **Satoshi** via `next/font/local` (weights 300/400/500/700), exposed
as `--font-satoshi` → `--font-sans`. Inputs are pinned to `16px` to stop iOS
zoom-on-focus. The rule skips `.demo-scope`: live-demo fields keep their own
designs' sizes, which are all 16px or more. Only those four weights exist:
don't use `font-semibold` (600 renders as Bold) and no italic face is loaded,
so italics are browser-synthesized. In Pencil, Satoshi is added as a custom
font and every text style reads the `font-sans` variable, except inline code,
which reads `font-mono` (Consolas). On the site `.text-inline-code` uses
Tailwind's mono stack, which shows Consolas on Windows and SF Mono on a Mac.
Design tools that
can't load a custom font use **Manrope** in its place. It sets a little wider
than Satoshi, so tight slots like the 52px skill label look fuller there than
on the site.

Type is **not** ad-hoc per component. Use the semantic utility classes from
`globals.css` — they bundle size, weight, tracking, leading, and responsive steps.
Display headings use `text-balance`; longer body leads use `text-pretty`.
Not every class steps at every breakpoint — check `globals.css` for the exact ladder.

**Headings**
- `.heading-hero` — 36 → 38 → 56 → 64px, bold, `leading-none`
- `.heading-page` — 32 → 40 → 48px, bold
- `.heading-display` — 20 → 24 → 28 → 32px, bold
- `.heading-section` — 20 → 24px (xl only), bold
- `.heading-sub` — 18 → 20px, bold
- `.heading-article` / `.heading-2` — article + section bodies
- `.heading-error` — 24 → 26 → 28 → 32px, **light**, wide tracking (error/404 voice)

**Body**
- `.text-intro` — 24 → 28 → 26 → 32px, medium (lead paragraphs; lg dips before xl)
- `.text-md` — 16 → 18 → 20px
- `.text-body-strong` — 15 → 16px, medium, generous `170%` leading (contact detail links)
- `.text-body-card` — 14 → 15 (desk) → 16px, card copy
- `.text-blockquote` — italic `text-base`, for pull quotes

**Labels & captions**
- `.text-caption` — 12 → 13 → 14px, medium
- `.text-eyebrow` — 11px uppercase, `0.07em` tracking
- `.text-overline` — 11px uppercase, bold, `0.10em` tracking
- `.text-tag`, `.text-skill-label`, `.text-meta`, `.text-toc`, `.text-cursor`
- `.text-inline-code` — mono, `0.85em`, glass chip (portable-text `<code>`)

**UI / component**
- `.btn-label` — 16 → 18px bold (primary button text)
- `.link-label`
- `.text-field-label`, `.text-field-input`, `.text-notice`
- `.text-form-error` (12px) — inline field validation (password gate)
- `.text-testimonial-name` / `.text-testimonial-role`

Rule of thumb: if you're reaching for raw `text-[NNpx]` in a component, check
whether a semantic class already exists. Component classes in `globals.css`
(e.g. `.project-card__tag`, `.project-card__subtitle`) carry layout and colour
only; their type comes from a semantic class applied alongside in the JSX
(`text-caption`, `text-md`). Add one to `globals.css` rather than
inlining a one-off scale.

**Line height.** Headings sit tight; reading text opens up.
- Headings 1 to 1.3: `.heading-hero` 1, `.heading-page` 1.15,
  `.heading-display` / `.heading-section` / `.heading-sub` /
  `.heading-article` / `.heading-2` 1.3 (`.heading-error` 1.4)
- Reading text 1.4 to 1.7: `.text-intro` 1.4, `.text-md` and `.text-caption`
  1.5, `.text-body-card` and `.text-blockquote` 1.6, `.text-body-strong` 1.7
- Labels and buttons 1.2 to 1.4 (`.btn-label`, `.link-label`, `.text-tag`,
  `.text-toc`, `.text-meta`, testimonial name and role)

**Tracking.** Headings tighten (-0.01 to -0.02em; the hero is +0.01em and
`.heading-error` +0.06em). Reading text opens up (+0.02 to +0.07em). Small
labels track widest (`.text-eyebrow` 0.07em, `.text-skill-label` 0.08em,
`.text-overline` 0.10em).

**Line length.** The case-study description caps at `max-w-[60ch]`. The body
has no cap on purpose: case studies vary in length and content, so the column
takes the width the layout gives it.

---

## Spacing, Radius & Breakpoints

Spacing and sizing use the default Tailwind scale. Write steps (`gap-1.5`,
`py-1.25`, `w-26`, `max-w-170`), not arbitrary px. px stays only inside
`calc()` (`w-[calc(100vw-32px)]`) and in `FloatingLabelInput`'s `left-[14px]`,
which has to match the 14px its JS notch geometry uses.

Section content is capped by two container tokens (`--container-*` in
`globals.css`, read by `max-w-*`): `max-w-column` (600px) below `tab`, lifted
with `tab:max-w-none`, and `max-w-page` (1440px) at `xl`. Every home section,
the craft index, the case-study article and the loading skeleton use the pair
(the hero and its skeleton cap their content at `max-w-170`, 680px, instead).

Page gutter: every section and page pads `px-4` (16px) below `tab`, then
`tab:px-10 → desk:px-14 → xl:px-20` (the hero steps at `md:px-10 → lg:px-16`).
Cards (`.testimonial-card`, `.cap-card`) pad `p-5` on mobile, `tab:p-6` up; the
contact card steps `p-6 → tab:p-10 → desk:p-14`.

Radius tokens (`globals.css` `@theme` → `rounded-*`; the fixed ones are
mirrored in `constants/tokens.ts` as `RADII`):

| Token | Value | Use |
|---|---|---|
| `pill` | 8px | Buttons / pills (`rounded-pill`) |
| `input` | 10px | Form fields (`rounded-input`) |
| `button-inset` | 7px | 1px-inset fill inside an 8px pill |
| `glass` | 12px | Glass cards / panels (`rounded-glass`); also `GlassSurface`, where it's fixed |
| `thumb` | 6px | 2px-inset thumb inside an 8px pill (live-demo Web / Mobile switch) |
| `device` | screen radius + 11px | Live-demo phone bezel, concentric with the screen (`rounded-device`) |
| `device-screen` | 62/440 of the screen's width | Phone screen: an iPhone 18 Pro Max's 62pt corners on its 440pt display, scaled to the rendered phone (`rounded-device-screen`) |

Cards, panels and framed media (`.testimonial-card`, `.cap-card`, `ProjectCard`,
skeleton cards, portable-text images, the craft cover and prototype embed) take
`rounded-glass`. Tags, the inline-code chip, skeleton text lines, the skip
link and the demo browser frame's URL bar take `rounded-pill`. The booking
dialog frame also takes `rounded-pill` on purpose (keep it at 8px). The live-demo
phone frame copies a real device's corners with `rounded-device` /
`rounded-device-screen`. They scale with the phone: `DeviceFrame` sets
`--device-screen-width`, so a smaller phone gets proportionally smaller
corners. Circles and capsules (avatars, spinner, ripple, the 6px capability
divider bars, the scrollbar thumb) take `rounded-full`. The one
`rounded-none` is a live demo in full screen, which drops the phone bezel and
fills the screen. No other radius is in use: never Tailwind steps like
`rounded-sm`/`md`/`lg`/`xl`/`2xl`.

Breakpoints are custom tokens — mirror them in `tokens.ts` (`BREAKPOINTS`) when a
layout decision is made in JS rather than CSS. These six are the complete set:
Tailwind's default `sm` and `2xl` are switched off (`initial` in `@theme`), so
`sm:` and `2xl:` classes don't exist.

| Token | Width | Purpose |
|---|---|---|
| `mobile` | 600px | Compact navbar / two-column card grids |
| `tab` | 730px | Compact tablet / landscape phone |
| `md` | 810px | Mobile↔tablet boundary (booking modal frame) |
| `desk` | 1088px | Compact desktop |
| `lg` | 1200px | Tablet↔desktop boundary |
| `xl` | 1440px | Widest step |

Mirrored in `tokens.ts`: `BACKGROUND`, `AMETHYST`, every fixed `--radius-*`
(`RADII`; the phone frame's two scale with the phone, so they have no px value)
and every `--breakpoint-*` (`BREAKPOINTS`; all six are read in JS: navbar,
booking modal, image `sizes`, live demos). Compare them with `<`, like a CSS
min-width variant: `width < BREAKPOINTS.TAB` means "below `tab:`". `MASK_BLACK`
and the `*_QUERY` media queries (`FINE_POINTER_QUERY`, mouse or trackpad present,
see Interaction Patterns; `REDUCED_MOTION_QUERY`) are JS-only; other `--color-*`
tokens stay CSS-only.
`src/constants/__tests__/tokens.test.ts` fails on any drift.

Case-study images (cover and body) share one `sizes` string,
`ARTICLE_IMAGE_SIZES` in `constants/layout.ts`. It mirrors the article
column's width at each breakpoint; change it with the page's gutter or sidebar.

---

## Glass Surfaces

Three recipes — do not conflate them.

**Card / panel glass** (`.testimonial-card`, `.cap-card`; also the contact info
card and craft sidebar via the same tokens):

- Fill `bg-glass-bg`, edge `border-glass-border`
- `.testimonial-card` / `.cap-card` (one shared rule): `backdrop-blur-[16px]
  backdrop-saturate-[180%]` on mobile, stepping to `tab:backdrop-blur-[32px]`.
  Always blur through these utilities. A hand-written `backdrop-filter` +
  `-webkit-backdrop-filter` pair gets collapsed by the CSS pipeline to the
  `-webkit-` one, which only Safari reads.
- Cap cards also paint a `--color-cap-spotlight` radial at `--mx`/`--my` via
  `useSpotlight` (not `SpotlightLayer` / `--color-spotlight`)
- Contact info card + craft sidebar: fixed `backdrop-blur-[32px]` /
  `backdrop-saturate-[180%]` with `rounded-glass`
- `--shadow-glass-card`: two inset highlights (1px top light, 1px bottom dark)
  plus a deep `0 8px 32px var(--color-shadow-deep)` drop

**Navbar `GlassSurface`** is a separate, denser recipe — not the card glass above:

- Fill `bg-surface/35`, `backdrop-blur-[20px] backdrop-saturate-300`
- Inset edge highlights via `shadow-glass-edge` (glass-border top / glass-bg
  bottom, no drop); the custom cursor pill reuses it
- Fixed `h-16` + `rounded-glass` (`12px`); the caller sizes it via `className`

**Frosted pill** (`TestimonialsButton`, the hero's "Echoes about me"):
`bg-surface-blur` + `backdrop-blur-md` (12px) behind a `border-glass-border` edge.

**Booking dialog**: the backdrop is `bg-surface-blur` + `backdrop-blur-xs` (4px);
the frame adds `backdrop-blur-sm` (8px) inside a `border-brand` edge.

**Elevated frame** (`shadow-elevated`, `0 8px 32px var(--color-shadow-strong)`):
a plain lifted drop with no glass edges, for the craft prototype embed and the
live-demo device frames.

**CTA shadows** (`--shadow-cta-glow`, `--shadow-cta-pressed`): the "Book a call"
resting amethyst glow and its inset press state. Motion reads them as
`var(--shadow-cta-*)`; never inline a shadow recipe in a component.

**Pressed-state shadows**: `--shadow-icon-pressed` (four-sided amethyst-950
inset) for the icon buttons sharing `ICON_LINK_BUTTON_STATES` (`NavbarButton`,
`SocialLinkButton`, `CopyEmailButton`), and `--shadow-close-pressed` for
`CloseButton`. `shadow-thumb` is the small lift under the live-demo switch thumb.

**ProjectCard** uses a 7-layer stacked `backdrop-filter` blur ladder
(0.5/1/2/4/8/16/32) for its progressive-blur reveal. This is deliberate — do not
collapse, reduce, or "optimize" the layer count even when paint-cost audits flag
it. It has been reverted once already.

---

## Motion

Spring-first, Apple-flavored. Shared configs live in `constants/animations.ts` —
reach for these before authoring a new transition.

**Springs**
- `SPRING_SNAP` — `{ duration: 0.18, bounce: 0 }` — press feedback and text-link fades (control hover is `INSTANT`)
- `SPRING_CURSOR` — `{ stiffness: 1000, damping: 45, mass: 0.35, restDelta: 0.001 }` — custom cursor follow; tight tracking with a hint of ease
- `SPRING_ENTRANCE` — `{ stiffness: 120, damping: 30, mass: 1 }` — hero elements
- `SPRING_NAV` — `{ stiffness: 120, damping: 20, mass: 1.5 }` — navbar slide-up

**Easing**
- `EASE_OUT` = `[0.23, 1, 0.32, 1]` — canonical UI-entrance curve (fast start,
  smooth settle). The `.gradient-button` CSS transition reuses these exact
  coefficients as `cubic-bezier`.
- `EASE_SCROLL` = `[0.32, 0.72, 0, 1]` over `SCROLL_DURATION` (0.8s) —
  programmatic page scroll (`lib/scroll.ts`: navbar, ToC, Back to top,
  `?scrollTo=` deep links). Longer and softer than UI feedback because it moves
  the whole page.

**Conventions**
- `HOVER_LIFT = { y: -1 }` — 1px tactile rise on button hover. Kept as a value
  channel (`{ y }`), never a `transform` string, so it composes with concurrent
  `scale`/entrance channels instead of overriding them.
- `whileTap={{ scale: 0.97 }}` — default press feedback on filled CTAs; some
  buttons opt out (e.g. `BookingButton` inset shadow, `TestimonialsButton`
  with a mouse, where the press drops the hover lift instead, and the Craft
  section's mobile "View all projects" text link, which taps to the brand
  colour).
- `STAGGER_PARENT` / `STAGGER_CHILD` — card-grid entrance (Craft,
  Capabilities): 50ms stagger, children `y 12→0` over 0.3s `EASE_OUT`.
- `INSTANT` — `{ duration: 0 }` for hover/default swaps that must not inherit a spring.
- **Hover restraint.** Hover on controls the pointer sweeps across often (icon
  buttons, the ToC, CTA hover lift) is instant (`INSTANT`); only press keeps
  `SPRING_SNAP`. Text links in content (portable-text links, the Craft "View all
  projects" link) keep a `SPRING_SNAP` fade. The hero CTAs (`BookingButton`,
  `TestimonialsButton`) keep the delayed entrance spring as their `transition`,
  so `whileHover` and `whileTap` each set their own transition with
  `out: true`. Mouse-out is then instant and release snaps, instead of falling
  back to the entrance spring and its 2s first-visit delay.
- `textRevealSpring(scaled, delay)` — TextReveal word spring (stiffness 400).
  Split words are separated by real space characters, never by margin alone:
  Google, copy-paste and screen readers read margin-spaced spans as one
  run-together string (it showed up unspaced in search snippets).
- `VIEWPORT_ONCE` — `{ once: true, margin: '-80px' }`, the shared scroll-entrance
  trigger. `fadeUp` uses it; grids pass it as `viewport={VIEWPORT_ONCE}`, never an
  inline copy.
- `fadeUp(delay)` — scroll-triggered section entrance: `opacity 0→1`, `y 16→0`,
  `VIEWPORT_ONCE`, spring `{ stiffness: 260, damping: 24 }`.
- **Never animate to `'transparent'`.** Motion can't interpolate the keyword, so
  the change snaps and logs a warning on every page. Use `var(--color-clear)` for
  see-through states, and animate `backgroundColor`, not the `background`
  shorthand (`NavbarButton`, `SocialLinkButton`).
- **Interaction feedback ceiling: ~300ms.** Hover/press/tap stays snappy.
  Longer Motion tweens are fine for section entrances/exits (hero crossfade,
  password-gate leave ~0.4–0.5s).
- **Hero entrance choreography** (seconds, timed to `TextReveal` at 0.06s/word):
  subtitle `1.2`, CTA buttons `2.0`, navbar `2.4`. Plays once per session, the
  first time the visitor reaches the hero (`useHeroIntroPlayed`; only
  `HeroSection` marks it, so arriving on a case study first doesn't use it up).
  On other pages the navbar slides up on the first page of a visit only.

---

## Interaction Patterns

### Buttons — pick the right one (`SpotlightButton.tsx` header)

- **Spotlight CTA** (radial cursor glow on a filled pill, navigates via `href`) →
  `SpotlightButton`, optionally wrapped in a named component for a fixed call
  site (`HomeButton`, `ViewAllProjectsButton` — these thin wrappers are
  intentional, keep them).
- **Icon / nav toggle** with discrete default/hover/pressed → `useButtonState` +
  a `states` style map (`NavbarButton`, `CloseButton`, `SocialLinkButton`).
- **One-off treatment** none of the above expresses (conic gradient, ripple) →
  bespoke component (`ContactButton`, `MobileContactButton`). The Cal.com
  booking trigger + modal (`BookingButton`, `BookingDialog`) is its own feature
  in `components/booking/`.

`useButtonState` is the shared default/hover/pressed machine. Motion fires
hover only for a mouse, trackpad or pen, so after a tap the button returns to
hover only while a real hover is in progress: touch screens of any width go
back to default, never sticking in the hover style.

### Hover vs touch layouts
Hover exists only with a mouse or trackpad. Tablets are touch devices, so a
width breakpoint alone never decides a hover-dependent layout or press
feedback. The `mouse:` variant (`globals.css`, same test as
`FINE_POINTER_QUERY`) does, and `useIsTouch()` (`hooks/useIsTouch.ts`) is the
same test in JS. `ProjectCard` uses the hover layout (info revealed on hover or
keyboard focus) only with `tab:mouse:`. Phones and touch tablets get the phone
layout at any width: tags inside the image, title and description below, tap
scale (`useIsTouch`, which also picks `TestimonialsButton`'s press).

Inside live demos, hover classes use the `demo-hover:` variant instead of
`hover:`. It needs a hovering pointer and is off inside the phone frame (phones
have no hover, even when the demo is viewed with a mouse). `useCanHover()`
(`demos/device.ts`) is the same rule for Motion.

Buttons get `cursor: pointer` from one base rule in `globals.css` (Tailwind v4's
preflight leaves them on the arrow). Don't add `cursor-pointer` per component.

When a `className` template interpolates, keep a space after the last class
before `${…}`. A class written right against `${` isn't seen by Tailwind's
scanner, so it is never generated (`overscroll-none` on the booking backdrop
was silently missing that way).

### Cursor spotlight
`useSpotlight` writes RAF-throttled `--mx`/`--my` CSS vars on the target.
`SpotlightLayer` paints the white radial for filled CTAs (`SpotlightButton`,
`BackToTop`): an 80px circle of `--color-spotlight` fading to transparent,
centred on the button until the pointer moves (`--mx`/`--my` default to 50%).
Capability cards reuse the hook with their own amethyst gradient:
`--color-cap-spotlight`, sized to the card's farthest corner and transparent
by 80% of it.

### Custom cursor
`SmoothCursor` hides the native cursor (gated on `body.smooth-cursor-active`, and
only on `(any-hover: hover) and (any-pointer: fine)` devices) and follows the
pointer via `useSpring` + `SPRING_CURSOR`. Position updates drive the springs
directly on `pointermove` (no RAF batching) so tracking stays tight. Hover
morph, click press (`scale: 0.96`), and label enter/exit all reuse `SPRING_SNAP`.
It's off in the embedded Sanity Studio (`/studio`), which keeps its own cursors.

Any element can opt into the expanded pill + label by setting
`data-cursor-label="…"` (e.g. `ProjectCard` → `"View project"`). Scroll
re-checks the last pointer position via RAF-throttled `elementFromPoint` so the
label clears when content moves away under a stationary cursor.

Over an iframe (the Cal.com booking embed, Figma prototypes) the cursor fades out
and the iframe's own pointer takes over: a cross-origin frame stops sending this
page pointer events, so the custom cursor can't follow inside it. It also fades out
when the pointer leaves the window, and reappears at the pointer on the next move.

Text fields restore the native text cursor; keyboard focus restores
`cursor: auto` so focus is always locatable. Both win because the hide rule
sits in `:where()` at zero specificity. Checkboxes, radios and other non-text
inputs stay hidden like everything else. Disabled entirely when
`prefers-reduced-motion` is set.

---

## Components

The states, sizes and anatomy of every interactive component, so a design
file or a new component can match them without reading the code. Sizes are
Tailwind steps with px in brackets. Hover means a mouse or trackpad only
([Hover vs touch layouts](#hover-vs-touch-layouts)). Files are under
`src/components/` unless the path starts with `demos/` or `app/`.

### Inventory

| Component | States | Size | File |
|---|---|---|---|
| `SpotlightButton`, `HomeButton`, `ViewAllProjectsButton` | `default` / `dark` variant; cursor glow; press `scale 0.97` | `h-11` (44), `px-4` | `buttons/SpotlightButton.tsx` |
| `BookingButton` (Book a call) | rest glow; hover lift; press drops the lift into the inset shadow | `h-11`, `px-4` | `booking/BookingButton.tsx` |
| `TestimonialsButton` (Echoes about me) | rest; hover lift + `border-hover` edge; press drops the lift (touch: `scale 0.97`) | `h-11`, `px-4` | `buttons/TestimonialsButton.tsx` |
| `.gradient-button` (Unlock case study) | rest; hover sweep; disabled at 50% while checking, after success or when rate-limited | full width, `px-9 py-3` | `auth/PasswordGate.tsx` |
| `ContactButton` | rest; hover arc ([below](#contact-button-arc)); press `scale 0.97` | `w-26` (104), `h-11` | `buttons/ContactButton.tsx` |
| `MobileContactButton` | rest; press ripple | full width, `h-11` | `buttons/MobileContactButton.tsx` |
| `NavbarButton` | icon-button table; label or icon-only layout | `w-26` with label (`gap-2`), `size-11` icon-only; 24px glyph | `buttons/NavbarButton.tsx` |
| `SocialLinkButton`, `CopyEmailButton` | icon-button table; copy swaps to a check for 2s | `size-11`; glyph 22 (LinkedIn), 20 (X, copy) | `buttons/` |
| `CloseButton` | close table | `size-11`, `border-2`, 20px glyph | `buttons/CloseButton.tsx` |
| `BackToTop` | hidden until 400px of scroll; cursor glow; press `scale 0.97` | `size-10` (40) icon-only; `lg:` `h-11` with label | `buttons/BackToTop.tsx` |
| `Logo` | default / hover / pressed SVGs, 80ms crossfade | `w-16 h-8` (64×32) | `nav/Logo.tsx` |
| `Navbar` (`GlassSurface`) | the section in view is current | `w-118` (472) × `h-16` (64); compact `w-[calc(100vw-32px)]` up to `max-w-110` (440); `px-6 py-2`, `gap-4` | `nav/Navbar.tsx` |
| ToC item | default `text-secondary`, `glass-border` rule; hover `text-primary`, `border-hover` rule; current `text-primary`, `brand` rule | `py-1.25`, `pl-3` (h2) / `pl-6` (h3), `border-l` | `nav/TableOfContents.tsx` |
| `FloatingLabelInput` | empty; focused; filled; error ([below](#floating-label-input)) | `px-3.5 py-3`, `pr-11` for the right slot, `rounded-input` | `auth/FloatingLabelInput.tsx` |
| Live-demo Web / Mobile switch | Web; Mobile | `p-0.5` track with a 1px `glass-border` edge; two equal columns (`grid-cols-2`), so both options take the wider label's width (71px at `xl`); `min-w-16 px-3 py-1` options, `rounded-thumb` thumb with `shadow-thumb` | `demos/LiveDemo.tsx` |
| Live-demo "View full screen" | touch phones only; press `scale 0.97` | `h-11`, `px-4`, `gap-2`, glass pill (`border-glass-border`, `bg-glass-bg`), 16px expand icon, `text-caption` | `demos/LiveDemo.tsx` |
| `ProjectCard` | mouse or trackpad from `tab`: rest shows the image only; hover or keyboard focus swaps in the hover image and fades in the blur, scrim, tags, title and description. Touch: tags inside the image, title and description below, press `scale 0.97` | `aspect-16/10`, `rounded-glass`; overlay `p-6 gap-3`; touch text `pt-2.5 px-1` | `sections/ProjectCard.tsx` |
| Text links | content: `text-brand`, underlined, external-link icon, hover 75% opacity. Action (404 and error page): `btn-label text-brand`, underlined, no hover. Nav ("View all projects" below `tab`): `link-label text-primary`, hover and press `brand` | inline; nav `h-9 px-1.5` | `portable-text/PortableTextLink.tsx`, `app/not-found.tsx`, `sections/CraftSection.tsx` |
| Skip link | hidden until keyboard focus, then fixed at `top-4 left-4` | `px-4 py-2`, `rounded-pill`, `bg-background`, `btn-label text-brand` | `app/layout.tsx` |
| `BookingDialog` | loading (spinner); error (open in a new tab); loaded | up to `max-w-215` × `max-h-200` | `booking/BookingDialog.tsx` |
| `.booking-spinner` | spinning; still at 50% opacity under reduced motion | `size-8`, `border-2` | `app/globals.css` |
| `SmoothCursor` | dot; label pill; press `scale 0.96` | dot 16; pill 120×36 | `effects/SmoothCursor.tsx` |
| Tag pill | one state | `px-3 py-1.25`, 1px `text-subtle` edge, `rounded-pill`, `text-tag`; tool tags add a 16px logo at `gap-1.5` | `sections/CapabilitiesSection.tsx` |

### State tables

Icon buttons (`ICON_LINK_BUTTON_STATES` in `SocialLinkButton.tsx`, shared by
`NavbarButton`, `SocialLinkButton` and `CopyEmailButton`):

| State | Border (1px) | Fill | Icon and navbar label | Shadow |
|---|---|---|---|---|
| default | `clear` | `clear` | `amethyst-400` | none |
| hover | `amethyst-300` | `clear` | `amethyst-200` | none |
| pressed | `amethyst-50` | `surface` | `amethyst-50` | `--shadow-icon-pressed` |

`CloseButton`:

| State | Border (2px) | Fill | Glyph | Shadow |
|---|---|---|---|---|
| default | `amethyst-700` | `amethyst-50` | `amethyst-700` | none |
| hover | `amethyst-900` | `amethyst-200` | `amethyst-900` | none |
| pressed | `amethyst-50` | `amethyst-700` | `amethyst-50` | `--shadow-close-pressed` |

Both swap to hover with `INSTANT` and press with `SPRING_SNAP`.

### Contact button arc

`ContactButton`'s hover is a lit edge, not a fill. The pill has a `surface`
base, then four copies of `conic-gradient(from var(--ca), transparent 249deg,
amethyst-400 249.6deg)`: sharp, blurred, and both again rotated 180°, so the
light shows on two opposite corners with a glow. A 1px inset
(`rounded-button-inset`, `surface` → `background` top to bottom) covers the
middle, leaving only the edge lit. On mouse enter the layers fade in and
`--ca` turns from 62° to 224°, both over 0.3s `EASE_OUT`; mouse leave runs it
back. Reduced motion skips both. The angle is written straight to the CSS
variable, never through React state.

`MobileContactButton` has no arc. A tap drops an `amethyst-100` circle at the
touch point that grows from 0.4× to 4× while fading from 35% to 0 over 0.3s
`EASE_OUT`.

### Card anatomy

- **Testimonial card** (`.testimonial-card`): a 44px avatar (`size-11`,
  `rounded-full`, `img-outline`) beside the name (`text-testimonial-name`)
  and role (`text-testimonial-role`, `text-secondary`) at `gap-3`, then the
  quote in `text-body-card`. Cards marked `wide` in `data/testimonials.ts`
  span the full row (`col-span-full`).
- **Capability card** (`.cap-card`): a 40px icon (`size-10`) beside a
  `heading-sub` title at `gap-3`, then a 6px divider bar (`h-1.5`,
  `rounded-full`) fading left to right into transparent. Each card has its
  own divider: Product Design and Skills `amethyst-400` → `700`, Design
  Engineering `600` → `900`, Tools `500` → `900`. The description is
  `text-body-card text-brand`.
- **Skill row**: a 52px label slot (`w-13`, `px-3 py-1.25`,
  `text-skill-label text-brand`), then the tags at `gap-4`. The padding leaves
  28px for the label, so "Design" already runs past it into the gap. Keep
  labels to one short word, or widen the slot for anything longer.
- **Contact detail row**: a `text-caption` label over the value
  (`text-body-strong`), with its icon button on the right at `gap-3`. A
  `glass-border` rule divides the rows, none under the last.

### Floating label input

The label sits 14px from the left (`left-[14px]`), centred vertically. When
the field is focused or filled it moves to the top edge and scales to 0.8
(0.2s `EASE_OUT`). The SVG border leaves a notch for it from 10px (14 − 4)
to 14 + label width × 0.8 + 4, so the gap clears the scaled label by 4px on
each side. The label is `text-secondary` at rest, `brand` when focused and
`error` when invalid. The border is `amethyst-400` at 50% opacity, 100% when
focused, and `error` when invalid.

---

## Design file

The Pencil design file (kept outside the repo) mirrors this document. Its
variables use the code's token names, so a value has the same name in both:

- **Colour:** the `--color-*` names, no raw hex. Pencil can't add opacity to a
  variable, so the few alpha mixes the site uses are variables of their own:
  `amethyst-400-20/40/50` (`amethyst-400/20` …), `cta-glow` (the 55% mix in
  `--shadow-cta-glow`) and `nav-glass` (`bg-surface/35`). See-through stops
  use `clear`.
- **Backgrounds:** the four WebGL backgrounds are the site's shaders, ported to
  Pencil shader fills, so they animate in the file too. Their colours are hex
  defaults in the shader files, the same exception as on the site
  ([WebGL Backgrounds](#webgl-backgrounds)).
- **Type:** each class is four variables, `<class>-size/-weight/-leading/-tracking`.
  Sizes and tracking switch on a `breakpoint` theme with the code's steps
  (`xl` … `base`), and each page frame sets its own breakpoint.
- **Spacing:** every padding and gap is a `space-N` variable, N being the
  Tailwind step (`space-1.5` = `p-1.5` = 6px). `focus-ring-offset` (3px) is
  the one value off the scale.
- **Radius:** `radius-*` for each `--radius-*`, plus `radius-full`,
  `radius-focus` (the 4px ring corner) and `radius-focus-pill` (8px + the 3px
  offset). The phone's two radii change with the breakpoint, like the phone.
- **Components:** pages are built from component instances, with a variant for
  each state in the tables above.
- **Pages:** drawn at 1440, 730 and 390 wide, and 900, 1024 and 844 tall. The
  live-demo phone follows the screen height, so it's drawn at the size those
  heights give (343, 375 and 317px screens).

Pencil can't draw a few things: borders take no layout space (bordered pieces
read 1px tighter a side), and there's no baseline alignment, `text-balance`
or negative shadow spread.

---

## Layering (z-index)
Fixed overlays stack in this order, lowest first. Keep new layers on these steps:

| Layer | z | Where |
|---|---|---|
| Background behind page content | `-z-10` | `NotFoundPasswordBg`. Its parent must be a stacking context (`isolate` on the 404 `<main>`, the gate's own `z-[200]`), or the body background paints over it |
| In-flow stacking inside a component | `z-[1]`–`z-10` | text over spotlights, card overlays |
| Floating nav, Back to top | `z-50` | `FloatingNav`, `BackToTop` |
| Password gate | `z-[200]` | `PasswordGate` |
| Booking dialog, skip link | `z-[9999]` | `BookingDialog`, `layout.tsx` |
| Custom cursor | `z-[10000]` | `SmoothCursor` — always on top, so it stays visible over the dialog |
| Live demo in full screen | top layer | `DeviceFrame` as an open `popover`, above every z-index. Touch phones only, where there's no custom cursor to cover |

## Accessibility

- **One `h1` per page**, naming the page. A section reused across pages takes
  its level as a prop (`CraftSection headingAs="h1"` on `/craft`). An overlay
  covering the page (the password gate) carries its own.
- **Headings go in order**, never skipping a level: page `h1` → section `h2` →
  card or sub-point `h3`. Pick the level from the structure and the look from a
  `.heading-*` / `.text-*` class, never the reverse (the case-study prototype
  `h2` is styled `.text-overline`).
- **Landmarks.** Every page has one `<main>`. Navigation sits in a `<nav>` with
  an `aria-label` ("Main navigation", "On this page").
- **Reading order is visual order.** No `order-*` or `*-reverse` to move content
  around. When a layout differs by breakpoint, render both and hide one (the
  case-study header's tags: `tab:hidden` / `hidden tab:flex`).
- **Native controls only.** `<button>` for actions, `<a>` / `Link` for
  navigation, never a clickable `div` or `span`. Icon-only buttons carry an
  `aria-label` (Close, Back to top, Copy email address).
- **Colour never works alone.** A red field comes with a message
  (`.text-form-error`); links in prose are underlined (`PortableTextLink`), not
  just brand-coloured.
- **Images.** Content images get real alt text (Sanity `alt`, falling back to
  the caption or title); decorative ones get `alt=""` (the logo, capability
  icons, the `ProjectCard` hover image).
- **Reduced motion is first-class.** `MotionConfig reducedMotion="user"` plus
  `usePrefersReducedMotion` for imperative cases. Spinners, skeleton pulse, and
  WebGL RAF loops all branch on `prefers-reduced-motion` (static frame when set).
- **Focus visibility.** `:focus-visible` → 2px `amethyst-400` outline, 3px offset.
  The ring follows the element's own `rounded-*` corners; elements with no radius
  (text links, ToC) get a 4px ring from a `@layer base` rule. Keep that rule in the
  base layer: unlayered, it overrides every `rounded-*` utility while focused.
  Sections that receive programmatic focus from the floating nav use an inset
  ring (`outline-offset: -4px`) so it doesn't extend off-screen. A ToC link moves
  focus to its heading (`tabIndex={-1}`), so keyboard users see the ring land
  there; mouse clicks show none (`:focus-visible`). Inside a live
  demo (`.demo-scope`) the ring takes that demo's `--demo-accent` colour.
- **Inputs deliberately suppress the native focus ring** (`outline: none` on
  `:focus-visible`) — focus is instead indicated by the animated SVG
  `NotchedBorder` *inside* `FloatingLabelInput.tsx` (amethyst-400 stroke, or
  `error` on invalid; opacity brightens 0.5 → 1 on focus, animated with `EASE_OUT`
  over 0.2s). Do not restore the native ring on inputs.
- **Explicit `role="list"`** on `<ul>` with `list-style: none` — Safari+VoiceOver
  strips the implicit role, so it's re-declared on purpose (eslint scoped to allow
  it). Don't "fix" these.
- Skip-to-content link, `lang="en-GB"`, axe target WCAG 2.0/2.1/2.2 AA
  (`npm run a11y`, run locally; one-time Chrome setup in the README).
- 6px custom scrollbar at 10% white, hover 15%.

---

## WebGL Backgrounds

OGL-driven shader backgrounds (`HeroBg`, `ContactBg` inside the contact card,
`TestimonialsVeil` via lazy `TestimonialsBg` — full strength behind Testimonials,
`opacity-35` behind the Contact section — and `NotFoundPasswordBg`) share
`useWebGLBackground`: pauses
RAF when off-screen, tab-hidden, or modal-occluded (via the framework-agnostic
`modal-store`); honors reduced motion; rebuilds on GL context loss. Hero /
Contact / NotFoundPassword cap DPR at 1.5; `TestimonialsVeil` hard-codes
`dpr: 1` (expensive CPPN fragment). Colors come from `tokens.ts` hex →
`hexToRgbNormalized` (`lib/color.ts`) since CSS vars can't reach shader uniforms.
Resolution uniforms are in drawing-buffer pixels, the unit `gl_FragCoord` counts
in: dividing by CSS pixels stretched `ContactBg` 1.5× on retina screens, and
cropped `TestimonialsVeil` (drawn at 0.6× size) to 60% of its pattern.
Hero shows a CSS gradient placeholder until the first frame, then crossfades —
no late pop-in, and a graceful fallback if WebGL never paints.

---

## Voice & Copy

Short, plain and confident. Say what was done and why, not how good it was.

- **No em dashes in paragraphs**: case studies, section copy, any running
  prose. Use a full stop, comma, colon or brackets instead. An em dash as a
  separator is fine: page titles (`Craft — …`), alt text, meta descriptions,
  short UI messages.
- **British spelling** (colour, organise, centre), matching `lang="en-GB"`.
- Buttons and labels are sentence case and read verb + object: Book a call,
  View project, Copy email address, Unlock case study.
- Title Case only for capability and skill names (Coded Prototypes, Motion &
  Interaction). `&` inside names, "and" in sentences.
- Nav labels are one word (Craft, Skills, Contact; the logo takes you home).
- Short sentences. A fragment is fine when it lands a point ("Then build
  them.").
- The spaced colon is house style: "Design Engineer : …", "The Problem :".
  Don't "fix" it.
- Oxford comma.
- Loading text ends in a real ellipsis character: Checking…
- Errors say what happened in plain words: "The calendar couldn't load."
- Avoid hype words (seamless, effortless, robust, powerful, leverage,
  elevate, cutting-edge, game-changing, world-class), exclamation marks and
  "It's not X, it's Y" lines.

**Case studies** (Sanity `caseStudy`: `brief`, `problem`, `goals`,
`uxStrategy`, `body`)

- Aim for 650 to 750 words, keeping all cases close in length.
- Keep the labels "The Problem : / The Shift : / The Decision :" and
  "Old / New".
- To shorten, cut a point repeated across fields. Never cut facts, numbers,
  hex values or tokens.
- A " " spacer block goes before every h2 after the first.

---

## Don'ts

The code don'ts from the sections above, in one place. Each one is explained
in its section; copy rules stay under [Voice & Copy](#voice--copy).

**Code style**
- Hex in components (only `tokens.ts`, and only where CSS can't reach)
- Raw `text-[NNpx]`; arbitrary px spacing (except inside `calc()` and
  `FloatingLabelInput`'s `left-[14px]`)
- `font-semibold` (renders as Bold); `rounded-sm/md/lg/xl/2xl`; `sm:` and
  `2xl:` (they don't exist)
- A class written right against `${` in a template
- A hand-written `backdrop-filter` pair; an inline shadow recipe
- `cursor-pointer` on individual components
- Copying `--color-*` hex into JS beyond the set mirrored in `tokens.ts`

**Motion**
- Importing `motion`, `motion(Component)`, `layout` / `layoutId` / `drag`
- CSS transitions for interactive states (except the three listed under
  Non-Negotiable Standards)
- Animating to `'transparent'` or the `background` shorthand
- `transform` strings (use value channels: `{ y }`, `{ scale }`)
- A new spring when a shared one fits; interaction feedback over ~300ms
- An inline copy of `VIEWPORT_ONCE`; TextReveal words spaced by margin only

**Layout and behaviour**
- Deciding a hover layout by width alone (use `mouse:` / `useIsTouch`);
  `hover:` inside live demos (use `demo-hover:`)
- A z-index off the [Layering](#layering-z-index) steps
- WebGL resolution uniforms in CSS pixels (use drawing-buffer pixels)

**Deliberate patterns: leave them alone**
- The `ProjectCard` 7-layer blur ladder
- `role="list"` on unstyled lists
- The notched border on inputs instead of the native focus ring
- The `HomeButton` / `ViewAllProjectsButton` wrappers

---

## Before you ship

- **Widths:** 390, 730 (`tab`), 1088 (`desk`), 1200 (`lg`: case-study
  sidebar, hero type step), 1440 (`xl`). Add 600 (`mobile`) and 810 (`md`)
  if you touched the navbar or the booking dialog. No sideways scroll,
  nothing cut off.
- **Touch tablet:** project cards use the phone layout, and nothing stays in
  its hover style after a tap.
- **Mouse or trackpad:** hover is instant, press snaps.
- **Keyboard only:** the skip link works, focus is visible everywhere (inputs
  show the notched border), and a ToC link moves focus to its heading.
- **Reduced motion on:** nothing moves (fades are fine), shaders and the
  spinner hold still, the native cursor is back.
- **Console:** no Motion warnings (an animation to `'transparent'` logs one on
  every page).
- **Diff:** no hex, raw px or new radius in components;
  `src/constants/__tests__/tokens.test.ts` passes if a token changed;
  `npm run a11y` for anything visible.
