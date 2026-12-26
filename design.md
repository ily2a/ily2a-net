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
| Picking or adding a colour or radius | [Tokens](#tokens), then the roles under [Color](#color) and [Spacing, Radius & Breakpoints](#spacing-radius--breakpoints) |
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
   - `.sweep-button` — `background-position` sweep across a multi-stop
     gradient, plus the paired `color` change on the same hover/active. Pure CSS
     expresses the gradient interpolation cleaner than a JS driver.
   - `Logo` state SVGs — `opacity` crossfade (`duration-logo`, 80ms). Nesting `m.div` inside
     the logo `m.button` breaks Motion gesture detection on mobile, so CSS stays.
   - Non-interactive loading chrome — `.skeleton` (`animate-pulse`) and
     `.booking-spinner` (`animate-spin`), both gated on `prefers-reduced-motion`.
2. **Semantic tokens for all colour and radius.** Components use role names
   (`bg-card`, `text-primary-foreground`, `rounded-card`, `var(--color-close-button)`),
   never a primitive (`amethyst-400`, `radius-8`), a hex, `transparent`, an
   opacity modifier (`/35`) or Tailwind's own palette and radii. The only hex
   outside `globals.css` lives in `tokens.ts`, for what CSS can't reach (WebGL
   shader uniforms, build-time metadata). [Tokens](#tokens) has the system;
   `design-tokens.test.ts` enforces it.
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

## Tokens

Colour, radius and blur come in two layers, all in `globals.css`:

1. **Primitives** (the plain `:root` block): raw values, named by what they
   are: `amethyst-400`, `ink-900`, `white-10`, `radius-8`, `blur-16`. They aren't Tailwind
   theme values, so no utility class exists for them.
2. **Semantic tokens** (`@theme inline`): named by the job they do:
   `card`, `primary-foreground`, `close-button-hover`, `radius-chip`, `blur-glass`. Each points at
   exactly one primitive. Components, and the design file, use only these.

Keywords sit outside both layers: `clear` (see-through, in a form Motion can
animate) and the radius keywords `none` and `full`.

Rules:

- **Name the job, not the value.** Two roles may share a primitive
  (`radius-control` and `radius-chip` are both 8px); change one without the other.
- **One hop.** A semantic token is `var(--<primitive>)` and nothing else. The
  phone frame's `radius-device*` are the only exception: they're computed from
  its rendered width.
- **No opacity modifiers.** A translucent colour is its own primitive
  (`amethyst-400-20` is amethyst-400 at 20%) with its own role (`cursor`). A
  whole layer that fades, like the section haze, uses element `opacity`.
- **Component roles.** A brand colour used inside one component gets a role
  named for it: `<part>` is a fill, `on-<part>` the text or icon on it,
  `<part>-border` its outline, states add `-hover` / `-pressed`, and gradient
  stops are numbered in drawing order (`cta-1`, `cta-2`).
- **Shadows** reference colour roles only.
- **Single-layer roles.** Page layers (`z-<role>`, see Layering) and CSS
  motion (`ease-out-strong`, `duration-<role>`) hold their value directly in
  `@theme`: no primitive scale sits under them. Motion's own timing lives in
  `constants/animations.ts` (see Motion).
- **JS mirrors.** `constants/tokens.ts` copies only what CSS can't reach
  (WebGL colours, metadata, Motion geometry). Components import its semantic
  names, never `AMETHYST` or `INK`.

`src/constants/__tests__/design-tokens.test.ts` enforces all of it. It flags:
a primitive or raw colour in a component, a class that names no token, a
raw Motion timing or blur outside `animations.ts`, an
unused token or primitive, a primitive whose name doesn't match its value, and
a variable the built stylesheet leaves out. `tokens.test.ts` keeps the JS
mirrors equal to the CSS. `drift.test.ts` (`npm run drift`) compares the shared
tokens and type classes with the component library's, when its folder is beside
this one; the library runs the same check.

---

## Color

Dark theme only. Amethyst is the single brand hue; the logo's violet appears
only in the shader scenes (the hero's door, the black hole, the event horizon)
and the section haze.

### Primitives

| Amethyst | Hex | Amethyst | Hex |
|---|---|---|---|
| `amethyst-50`  | `#f6f6f9` | `amethyst-500` | `#9c95b6` |
| `amethyst-100` | `#eeecf3` | `amethyst-600` | `#8479a0` |
| `amethyst-200` | `#dedee8` | `amethyst-700` | `#6c6284` |
| `amethyst-300` | `#cbc9da` | `amethyst-800` | `#5a516c` |
| `amethyst-400` | `#b2adc7` | `amethyst-900` | `#484257` |
| | | `amethyst-950` | `#2e2937` |

| Ink (blue-grey neutrals) | Hex | Other | Value |
|---|---|---|---|
| `ink-50`  | `#f3f5f6` | `red` | `#ff2244` |
| `ink-400` | `#95abba` | `green` | `#4ade80` |
| `ink-500` | `#606f7b` | `black` | `#000000` |
| `ink-600` | `#5a6874` | | |
| `ink-900` | `#151a1e` | `violet` (the logo's) | `#7b59d7` |
| `ink-925` | `#121619` | | |
| `ink-950` | `#0d1012` | | |

Translucent steps are named `<colour>-<alpha %>`: `white-4`, `white-8`,
`white-10`, `white-12`, `white-15`, `white-25`, `white-30`; `black-20`,
`black-25`, `black-30`, `black-40`, `black-70`; `ink-900-35`, `ink-900-50`;
`amethyst-400-13`, `-20`, `-40`, `-50`, `-55`. White has no opaque primitive
(nothing uses it), so its steps are white at that alpha.

### System roles

| Role | Primitive | Use |
|---|---|---|
| `background` | `ink-950` | Page background; also `themeColor` and the web app manifest colours (`src/app/manifest.ts`) |
| `card` | `ink-900` | Cards, raised panels, skeletons |
| `surface-blur` | `ink-900-50` | Frosted fill over media (Testimonials button, booking backdrop) |
| `surface-glass` | `ink-900-35` | The navbar's glass |
| `field` | `ink-925` | Text-field fill (`FloatingLabelInput`) |
| `foreground` | `ink-50` | Body and headings |
| `muted-foreground` | `ink-400` | Supporting copy |
| `primary` | `amethyst-400` | Brand fills and accent text |
| `primary-hover` | `amethyst-300` | A brand fill under the mouse (`Button`'s `brand` variant) |
| `primary-foreground` | `amethyst-950` | Text and icons on a brand fill (filled CTA, project-card tags, sweep button) |
| `brand-glow` | `amethyst-400-13` | Capability-card cursor glow |
| `brand-glow-strong` | `amethyst-400-55` | "Book a call" resting glow (`--shadow-cta-glow`) |
| `ring` | `amethyst-400` | `:focus-visible` outline |
| `destructive` / `success` | `red` / `green` | Validation, error and success states |
| `glass-bg` / `glass-border` | `white-4` / `white-8` | Glass card fill and edge |
| `glass-highlight` / `glass-shade` | `white-12` / `black-20` | Inset edges of `--shadow-glass-card` |
| `border-hover` | `white-25` | Hover edge |
| `image-outline` | `white-10` | inset edge ring on images (`.img-outline`: `--image-outline-width` 1px at `--image-outline-offset` -1px) |
| `scrollbar` / `scrollbar-hover` | `white-10` / `white-15` | Scrollbar thumb |
| `spotlight` | `white-30` | Cursor radial glow on buttons |
| `scrim` | `black-70` | Project-card bottom fade |
| `shadow` / `shadow-deep` / `shadow-strong` | `black-25` / `black-30` / `black-40` | Elevation (`shadow-deep` is the glass-card drop) |
| `mask` | `black` | Solid stops in CSS `mask-image` gradients (the project card's blur bands) |
| `clear` | keyword `rgba(0,0,0,0)` | See-through, for Motion colour animations and gradient fades (Motion can't animate `transparent`) |

### Component roles

| Component | Roles → primitive |
|---|---|
| `SpotlightButton` | default: `primary` + `primary-foreground`, hover `primary-hover` → `300`; dark: `spotlight-button-dark` → `700`, `on-spotlight-button-dark` → `100`, hover `spotlight-button-dark-hover` → `800` (darker, not `600`, where the label drops to 3.4:1; `800` gives 6.3:1) |
| `BackToTop` | `back-to-top` → `900`, `on-back-to-top` → `100`, hover `back-to-top-hover` → `800` |
| "Book a call" | `cta-1` → `100` to `cta-2` → `400`, top to bottom; text `primary-foreground` |
| `CloseButton` | rest `close-button` → `50`, `close-button-border` / `on-close-button` → `700`; hover `-hover` → `200` / `900`; pressed `-pressed` → `700` / `50` |
| Icon buttons (social, navbar) | `on-icon-button` → `400`; hover `icon-button-border-hover` → `300`, `on-icon-button-hover` → `200`; pressed `icon-button-border-pressed` / `on-icon-button-pressed` → `50`; `icon-button-shade` → `950` (pressed inset shadow) |
| `.sweep-button` (password gate) | `sweep-button-1…5` → `100`, `300`, `500`, `700`, `950`; text `primary-foreground` |
| `ContactButton compact` | `ripple` → `100` |
| `CopyEmailButton` (Email me) | glyph `foreground`, the tick too; after a press the edge and ring take `primary` (copied) or `destructive` (failed), and the alert glyph `destructive` |
| `SmoothCursor` | `cursor` → `amethyst-400-20`, `cursor-border` → `amethyst-400-40` |
| `FloatingLabelInput` | `field-border` → `amethyst-400-50`, `field-border-focus` → `400` (invalid: `destructive`) |
| Small parts | `tag-border`, `spinner-track`, `browser-dot` → `ink-600`; `switch-thumb` → `ink-500` (3:1 from its track on the page and on glass, with its words at 4.5:1) |
| GitHub hover card (hero) | `contribution-0…4` → `white-8`, `600`, `400`, `200`, `50` (none to busiest) |
| Library card (hero) | `blueprint` → `amethyst-400-50` (dashed outlines), `blueprint-track` → `white-8` (switch and slider tracks); the rest is `primary` / `primary-foreground` / `foreground` |
| Capability dividers | `divider-light-1/2` → `400` / `700` (Product Design, Skills); `divider-mid-1/2` → `500` / `900` (Tools); `divider-deep-1/2` → `600` / `900` (Design Engineering) |
| Section separator | `section-line` → `400` (hairline), `section-haze` → `violet` |
| WebGL backgrounds | `scene-1…7` (the hero's door, the black hole, the event horizon) → `ink-950`, `950`, `700`, `violet`, `400`, `ink-400`, `50` |

The sweep button paints its five stops left to right at 0 / 20 / 40 / 70 /
100%, mirrored back out to `sweep-button-1` at 200%, at
`background-size: 200%`. On hover (mouse or trackpad only)
`background-position` slides 0% → 100% over 220ms (`--transition-duration-sweep`),
bringing the mirrored half (dark on the left) into view, and the `primary-foreground`
text turns `foreground` over 160ms (`--transition-duration-sweep-label`),
both on `--ease-out-strong`, the CSS copy of `EASE_OUT`.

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

**Type scale.** The classes are the roles; they're built from one scale in
`globals.css` › Type scale, the way spacing builds layout:
- sizes `text-11` … `text-48`, named by px (11, 12, 13, 14, 15, 16, 18, 20,
  24, 26, 28, 32, 40, 48), plus `text-em-85` (inline code, 85% of its line)
- leading `leading-115` … `leading-170`, named by percent (115, 120, 130,
  140, 150, 160, 170), plus `leading-none` and `leading-20px` (the booking
  notice's 14/20)
- tracking `tracking-1` … `tracking-10` in hundredths of an em (1, 2, 4, 6, 7,
  8, 10); a negative one is the utility's minus (`-tracking-1` = -0.01em)

Only the type classes read the scale. `design-tokens.test.ts` fails a
component that uses a step, an arbitrary size, leading or tracking, or one of
Tailwind's own sizes (`text-sm`) outside the live demos, and an unknown
`leading-N` (Tailwind would quietly read it as a spacing step).
Display headings use `text-balance`; longer body leads use `text-pretty`.
Not every class steps at every breakpoint — check `globals.css` for the exact ladder.

**Headings**
- `.heading-page` — 32 → 40 → 48px, bold
- `.heading-display` — 20 → 24 → 28 → 32px, bold
- `.heading-section` — 20 → 24px (xl only), bold
- `.heading-sub` — 18 → 20px, bold
- `.heading-article` / `.heading-2` — article + section bodies
- `.heading-error` — 24 → 26 → 28 → 32px, **light**, wide tracking (error/404 voice)

**Body**
- `.text-intro` — 24 → 28 → 26 → 32px, medium (lead paragraphs; lg dips before xl)
- `.text-hero-lead` — 24 → 26px (from `md`), **light**, balanced (the hero statement; never bigger than on desktop)
- `.text-hero-role` — 18 → 20 → 24px, medium (the hero's "Design Engineer"; no xl step)
- `.text-md` — 16 → 18 → 20px
- `.text-body-strong` — 15 → 16px, medium, generous `170%` leading (contact detail links)
- `.text-body-card` — 14 → 15 (desk) → 16px, card copy
- `.text-blockquote` — italic 16px, for pull quotes

**Labels & captions**
- `.text-caption` — 12 → 13 → 14px, medium
- `.text-eyebrow` — 11px uppercase, `0.07em` tracking
- `.text-overline` — 11px uppercase, bold, `0.10em` tracking
- `.text-tag` — 13 → 14px (xl), medium (both `Tag` variants)
- `.text-handle` — 13px, medium (the preview cards' GitHub handle and library name)
- `.text-skill-label`, `.text-meta`, `.text-toc`, `.text-cursor`
- `.text-inline-code` — mono, `0.85em`, glass chip (portable-text `<code>`)

**UI / component**
- `.btn-label` — 16 → 18px bold (primary button text)
- `.link-label`
- `.text-field-label`, `.text-field-input`, `.text-notice`
- `.text-form-error` (12px) — inline field validation (password gate)
- `.text-testimonial-name` / `.text-testimonial-role`

Rule of thumb: if you're reaching for a size in a component, check whether a
semantic class already exists. Component classes in `globals.css`
(e.g. `.project-card__subtitle`) carry layout and colour
only; their type comes from a semantic class applied alongside in the JSX
(`text-caption`, `text-md`). Add one to `globals.css` rather than
inlining a one-off scale.

**Line height.** Always a percent of the class's own size (the `leading-*`
steps), so a child inherits the line, not a factor. Headings sit tight;
reading text opens up.
- Headings 1 to 1.3: `.heading-page` 1.15, `.heading-display` /
  `.heading-section` / `.heading-sub` / `.heading-article` / `.heading-2` /
  `.text-hero-role` 1.3 (`.heading-error` 1.4)
- Reading text 1.4 to 1.7: `.text-intro` / `.text-hero-lead` 1.4, `.text-md` and `.text-caption`
  1.5, `.text-body-card` and `.text-blockquote` 1.6, `.text-body-strong` 1.7
- Labels and buttons 1.2 to 1.4 (`.btn-label`, `.link-label`, `.text-tag`,
  `.text-toc`, `.text-meta`, testimonial name and role)

**Tracking.** Headings tighten (-0.01 to -0.02em; `.heading-error` is
+0.06em). Reading text opens up (+0.02 to +0.07em). Small
labels track widest (`.text-eyebrow` 0.07em, `.text-skill-label` 0.08em,
`.text-overline` 0.10em).

**Line length.** The case-study description caps at `max-w-lede` (60ch). The body
has no cap on purpose: case studies vary in length and content, so the column
takes the width the layout gives it.

---

## Spacing, Radius & Breakpoints

Spacing and sizing use the default Tailwind scale. Write steps (`gap-1.5`,
`py-1.25`, `w-26`, `max-w-170`), never arbitrary px. Inside a `calc()`, name
the step with `--spacing(n)` (`h-[calc(100dvh-(--spacing(10)))]`); CSS rules
do the same (`scroll-padding-bottom: --spacing(24)`). A size with a job of its
own gets a role in `globals.css` instead.

Section content is capped by two container tokens (`--container-*` in
`globals.css`, read by `max-w-*`): `max-w-column` (600px) below `tab`, lifted
with `tab:max-w-none`, and `max-w-page` (1440px) at `xl`. Every home section,
the craft index, the case-study article and the loading skeleton use the pair
(the hero and its skeleton cap their content at `max-w-170`, 680px, instead,
and from `md` start at the width the text lands on, `md:w-118.75`, 475px).
Three more: `max-w-lede` (60ch, the case-study description), `w-floating`
(the viewport less a 16px gutter each side: the compact navbar and the
password card, both up to `max-w-110`), and in Layout `pb-hero-lift`
(a third of the viewport) and `grid-cols-capabilities` (`2fr 1fr`).

**Hero placement.** Phones top-align the hero block (`pt-30`). From `md` it
is centred in the top two-thirds of the viewport (`md:pb-hero-lift`, `100vh / 3`,
with `items-center-safe`), so its middle sits at one-third of the height;
`safe` falls back to the top when a short viewport can't fit it. The column
then shrinks to its widest line (`useHugContentWidth` in `HeroSection.tsx`),
so a balanced, wrapped statement sits truly centred instead of leaning left.
That runs after the first paint, so `md:w-118.75` already holds the result, or
the name would jump right as the page loads: measure it again when the text
changes.
Visible gaps hold at 28px name → role, 36px role → statement and 36px
statement → buttons at every breakpoint.

Page gutter: every section and page pads `px-4` (16px) below `tab`, then
`tab:px-10 → desk:px-14 → xl:px-20` (the hero steps at `md:px-10 → lg:px-16`).
`Section` (`sections/Section.tsx`) is that shell for Craft, Capabilities,
Testimonials, Contact and the loading skeleton: the gutter, `py-7 → tab:py-8 →
desk:py-10` (`clearNav`: `pb-31` instead, for the last section under the
floating navbar), and the centred column at `gap-5 → tab:gap-8`.
`SectionHeader` is its title (`heading-section`) over the description
(`text-md text-muted-foreground`) at `gap-2`.
Grid cards (`GlassCard grid`: testimonials, capabilities) pad `p-5` on mobile, `tab:p-6` up; the
contact card steps `p-6 → tab:p-10 → desk:p-14`.

Radius follows the same two layers as colour ([Tokens](#tokens)). The
primitives are named by size: `radius-2`, `-4`, `-6`, `-7`, `-8`, `-10`, `-12`. The
roles below are what components use (`rounded-<role>`):

| Role | Primitive | Use |
|---|---|---|
| `control` | `radius-8` | Buttons, the Web / Mobile switch track, the skip link |
| `control-inset` | `radius-7` | A fill 1px inside a control (Contact button) |
| `thumb` | `radius-6` | The switch thumb, 2px inside its track |
| `chip` | `radius-8` | Tags, the inline-code chip, the browser frame's URL bar, the cursor label |
| `skeleton` | `radius-8` | Skeleton text and button lines |
| `dialog` | `radius-8` | The booking dialog frame (keep it at 8px) |
| `field` | `radius-10` | Text fields |
| `card` | `radius-12` | Cards and panels (every `GlassCard`: testimonials, capabilities, the contact card, the craft sidebar, the hero's preview cards; `ProjectCard`, skeleton cards, the prototype embed, the browser frame, the navbar's `GlassBar`) |
| `image` | `radius-12` | Standalone images (the craft cover, portable-text figures) |
| `focus` | `radius-4` | The focus ring's corners on elements with no radius of their own |
| `contribution` | `radius-2` | The contribution squares in the hero's GitHub hover card |
| `device` | screen radius + 11px | Live-demo phone bezel, concentric with the screen (`rounded-device`) |
| `device-screen` | 62/440 of the screen's width | Phone screen: an iPhone 18 Pro Max's 62pt corners on its 440pt display, scaled to the rendered phone (`rounded-device-screen`) |

The phone frame's two scale with the phone: `DeviceFrame` sets
`--device-screen-width`, so a smaller phone gets proportionally smaller
corners. Circles and capsules (avatars, spinner, ripple, the 6px capability
divider bars, the scrollbar thumb, the cursor dot) take the `full` keyword. The
one `rounded-none` is a live demo in full screen, which drops the phone bezel
and fills the screen. No other radius is in use: never Tailwind steps like
`rounded-sm`/`md`/`lg`/`xl`/`2xl`, bare `rounded`, or a primitive.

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

Mirrored in `tokens.ts`, for what CSS can't reach: the primitive ramps
`AMETHYST`, `INK` and `VIOLET` (in full, but components never import them), and the
semantic `BACKGROUND` (metadata and manifest), `SCENE` (the WebGL
backgrounds' stops), `RADII` (`CHIP` and `FIELD` for Motion and SVG geometry,
plus `FULL`, a number standing in for the `full` keyword so Motion can animate it) and every `--breakpoint-*` (`BREAKPOINTS`;
all six are read in JS: navbar, booking modal, image `sizes`, live demos).
Compare breakpoints with `<`, like a CSS min-width variant:
`width < BREAKPOINTS.TAB` means "below `tab:`". The `*_QUERY` media queries
(`FINE_POINTER_QUERY`, mouse or trackpad present, see Interaction Patterns;
`REDUCED_MOTION_QUERY`) are JS-only; every other token stays CSS-only.
`src/constants/__tests__/tokens.test.ts` fails on any drift.

Case-study images (cover and body) are one component, `ArticleImage`
(`ui/ArticleImage.tsx`), and share one `sizes` string, `ARTICLE_IMAGE_SIZES`
in `constants/layout.ts`. It mirrors the article column's width at each
breakpoint; change it with the page's gutter or sidebar.

---

## Glass Surfaces

Backdrop blur follows the same two layers as colour and radius
([Tokens](#tokens)): primitives `blur-4`, `-8`, `-12`, `-16`, `-20`, `-32`,
and these roles (`backdrop-blur-<role>`). Tailwind's own blur sizes (`xs`,
`sm`, `md`…) and arbitrary blurs are refused by the design-token test. The
`blur(…)` values Motion animates (label swaps, the cursor) are motion, not
surfaces, and stay in the animation.

| Role | Primitive | Use |
|---|---|---|
| `glass` | `blur-32` | Card and panel glass (`GlassCard`) |
| `glass-grid` | `blur-16` | Grid glass cards below `tab`, where several are on screen |
| `bar` | `blur-20` | The navbar and the cursor label (`GLASS_BAR`) |
| `frosted` | `blur-12` | Frosted pills (`Button`'s `glass` variant) |
| `dialog` | `blur-8` | The booking dialog's frame |
| `backdrop` | `blur-4` | The page behind the booking dialog |
| `ladder` | `blur-32` | `ProjectCard`'s hover ladder: the deepest of its seven layers; each layer above halves it, down to 0.5px (`calc(var(--blur-ladder) / n)`) |

Saturation has no token group in Tailwind; it uses the plain steps
`backdrop-saturate-180` (card glass) and `backdrop-saturate-300` (bar glass).

Three recipes — do not conflate them. The first two live in
`effects/Glass.tsx`; never rebuild them from utilities by hand.

**Card / panel glass** (`GlassCard`: the testimonial and capability cards, the
contact card, the craft sidebar, the hero's preview cards):

- `rounded-card`, edge `border-glass-border`, `backdrop-blur-glass
  backdrop-saturate-180`, `shadow-glass-card`
- Fill `bg-glass-bg`; `overlay` (the hero's preview cards, which float over any
  section) takes `bg-surface-blur` instead
- `grid` (testimonials, capabilities): `backdrop-blur-glass-grid` below `tab`,
  stepping to `tab:backdrop-blur-glass`, plus the grid cards' padding and gap
- Always blur through these utilities. A hand-written `backdrop-filter` +
  `-webkit-backdrop-filter` pair gets collapsed by the CSS pipeline to the
  `-webkit-` one, which only Safari reads.
- `spotlight` (capability cards, with `grid`): a `--color-brand-glow` radial
  at `--mx`/`--my` via `useSpotlight` (not `SpotlightLayer` /
  `--color-spotlight`), drawn by `effects/GlassGlow.tsx`, a client module, so
  `GlassCard` itself still renders in server components
- `--shadow-glass-card`: two inset highlights (1px top light, 1px bottom dark)
  plus a deep `0 8px 32px var(--color-shadow-deep)` drop

**Bar glass** (`GLASS_BAR`) is a separate, denser recipe — not the card glass above:

- `backdrop-blur-bar backdrop-saturate-300` with inset edge highlights via
  `shadow-glass-edge` (glass-border top / glass-bg bottom, no drop)
- The navbar's `GlassBar`: fill `bg-surface-glass` (surface at 35%), fixed
  `h-16` + `rounded-card` (`12px`); the caller sizes it via `className`
- The custom cursor pill: its own `bg-cursor` fill and `cursor-border` edge

**Frosted pill** (`Button`'s `glass` variant: `TestimonialsButton`, the hero's "Echoes about me"; `CopyEmailButton`, the contact card's email; the live demo's "View full screen"):
`bg-surface-blur` + `backdrop-blur-frosted` (12px) behind a `border-glass-border` edge.

**Booking dialog**: the backdrop is `bg-surface-blur` + `backdrop-blur-backdrop` (4px);
the frame adds `backdrop-blur-dialog` (8px) inside a `border-primary` edge.

**Elevated frame** (`shadow-elevated`, `0 8px 32px var(--color-shadow-strong)`):
a plain lifted drop with no glass edges, for the craft prototype embed and the
live-demo device frames.

**CTA shadows** (`--shadow-cta-glow`, `--shadow-cta-pressed`): the "Book a call"
resting glow (`brand-glow-strong` under a `spotlight` hairline) and its inset
press state. Motion reads them as `var(--shadow-cta-*)`; never inline a shadow
recipe in a component. Every shadow takes its colours from colour roles.

**Pressed-state shadows**: `--shadow-icon-pressed` (four-sided
`icon-button-shade` inset) for `Button`'s `ghost` icon buttons (`NavbarButton`,
`SocialLinkButton`), and `--shadow-close-pressed` for its `close` variant
(`CloseButton`). `shadow-thumb` is the small lift under the live-demo switch thumb.

**ProjectCard** uses a 7-layer stacked `backdrop-filter` blur ladder
(0.5/1/2/4/8/16/32) for its progressive-blur reveal. This is deliberate — do not
collapse, reduce, or "optimize" the layer count even when paint-cost audits flag
it. It has been reverted once already.

---

## Motion

Spring-first, Apple-flavored. Every duration, ease, spring, delay, distance,
size, opacity and animated blur lives in `constants/animations.ts`, named by
its job (distances by their step); components import the role, never a
number. `design-tokens.test.ts` fails on a numeric `duration`/`delay`/`ease`/
spring key, an `x`/`y`/`scale`/`opacity`/`rotate`/`pathLength` other than 0
or 1, or a `blur(Npx)` string anywhere else (`0` and `1` are rest and none). Reach for an existing role before
adding one; a new job gets a new role, even when its value matches another's.

The few CSS transitions (the sanctioned exceptions above) read CSS roles in
`globals.css` › Motion: `--ease-out-strong` (= `EASE_OUT`, a test keeps them
equal) and `--transition-duration-sweep` / `-sweep-label` / `-logo`, used as
`duration-<role>`. The test rejects arbitrary or bare `duration-*`, arbitrary
`ease-*` (Tailwind's own `ease-in`/`-out`/`-in-out` are allowed), any CSS
`delay-*`, and raw times or curves in a `transition`/`animation` declaration.

**Rules.** Taken on 2026-12-21 from transitions.dev's motion rules, in our
words: their ideas, not their numbers or names (their `--ease-out` and
`--ease-in-out` would clash with Tailwind's). They hold for this site, the
library's components and the library's own site.
1. **Closing is quicker than opening.** Nothing bounces or waits on the way
   out: `POPOVER_OUT` after `POPOVER_IN`, `DIALOG_OUT` after `SPRING_SNAP`,
   the library's popups 150ms after 200. A delay may only sequence two things
   (an icon erases, then the next draws) or filter an accidental trigger (a
   tooltip's wait).
2. **Some moves take the same time both ways:** tabs, accordions, an icon or
   a label swapping.
3. **A press never shrinks below 0.95** (`PRESS_SCALE` 0.97 for a button with
   text), and a key press looks like a click: Space presses a `Button` as
   Enter does (`useSpacePress`; Motion only does Enter).
4. **A busy sign waits.** A spinner or a "Checking…" shows only once the work
   has taken `SPINNER_WAIT_MS` (300), so quick work never shows one, then stays
   at least `SPINNER_HOLD_MS` (500), so it never flashes: the result waits for
   it (`useShowSpinner`, and `holdSpinner` for work a component runs itself).
5. **A progress bar only moves forward,** and jumps back on a reset. It slides
   a full-width fill, never animates a width.
6. **A list is in within ~300ms.** Items start a beat apart (50ms here), closer
   in a long list. Nothing animates on first load, while filtering, or on a
   page change.
7. **Text that changes length** eases its box to the new size, or keeps its
   size, so its neighbours never jump (`CopyEmailButton` keeps its width).
8. **When popups stack, only the top one animates.**
9. **A state you can toggle back turns around mid-move** instead of finishing
   first; quick toggles don't pile up and the last one wins. Springs and CSS
   transitions do this already: never queue a toggle behind
   `onAnimationComplete`.
10. **Never animate** the text caret's movement or typed characters, the
    visitor's own scrolling, a window resize, a theme switch, or anything that
    repeats on its own every few seconds.

**Kept on purpose**, where ours wins over those rules:
- Mouse-out snaps (hover restraint, below); only a press keeps a spring.
- The hero entrance, TextReveal, the designed scroll entrances (`fadeUp`, the
  card grids) and the library card's drawing animate on arrival: they're the
  show, not feedback. A grid's stagger still fits in ~300ms.
- Field borders fade on focus (the floating label's notch; the library's OTP
  input and Prompt input).
- Not settled: under reduced motion the booking spinner holds still at 50%,
  while the library's Spinner keeps turning so it never looks stuck.

**Springs**
- `SPRING_SNAP` — `{ duration: 0.18, bounce: 0 }` — press feedback and text-link fades (control hover is `INSTANT`)
- `SPRING_CURSOR` — `{ stiffness: 1000, damping: 45, mass: 0.35, restDelta: 0.001 }` — custom cursor follow; tight tracking with a hint of ease
- `SPRING_ENTRANCE` — `{ stiffness: 120, damping: 30, mass: 1 }` — hero elements
- `SPRING_NAV` — `{ stiffness: 120, damping: 20, mass: 1.5 }` — navbar slide-up

**Easing**
- `EASE_OUT` = `[0.23, 1, 0.32, 1]` — canonical UI-entrance curve (fast start,
  smooth settle). CSS reads it as `--ease-out-strong` (the `.sweep-button`).
- `EASE_SCROLL` = `[0.32, 0.72, 0, 1]` over `SCROLL_DURATION` (0.8s) —
  programmatic page scroll (`lib/scroll.ts`: navbar, ToC, Back to top,
  `?scrollTo=` deep links). Longer and softer than UI feedback because it moves
  the whole page.

**Conventions**
- `HOVER_LIFT = { y: -1 }` — 1px tactile rise on button hover. Kept as a value
  channel (`{ y }`), never a `transform` string, so it composes with concurrent
  `scale`/entrance channels instead of overriding them.
- `Button`'s `press` prop: `scale` (`whileTap` scale 0.97 on `SPRING_SNAP`)
  is the default press feedback on filled CTAs; `lift` is the hero and contact
  card buttons' `HOVER_LIFT`, whose press drops the lift with a mouse and
  scales on touch, unless the button passes its own pressed look
  (`BookingButton` drops its glow). The Craft
  section's mobile "View all projects" text link taps to the brand colour.
- `STAGGER_PARENT` / `STAGGER_CHILD` — card-grid entrance (Craft,
  Capabilities): 50ms stagger, closer in a long grid so the last card has
  started by 0.3s; children `y 12→0` over 0.3s `EASE_OUT`.
- `INSTANT` — `{ duration: 0 }` for hover/default swaps that must not inherit a spring.
- **Hover restraint.** Hover on controls the pointer sweeps across often (icon
  buttons, the ToC, CTA hover lift) is instant (`INSTANT`); only press keeps
  `SPRING_SNAP`. Text links in content (portable-text links, the Craft "View all
  projects" link) keep a `SPRING_SNAP` fade. The hero CTAs (`BookingButton`,
  `TestimonialsButton`) keep the delayed entrance spring as their `transition`,
  so `Button`'s `lift` gives `whileHover` and `whileTap` each their own
  transition with `out: true`. Mouse-out is then instant and release snaps, instead of falling
  back to the entrance spring and its 2s first-visit delay.
- `textRevealSpring(delay)` — TextReveal word spring (stiffness 400).
  Split words are separated by real space characters, never by margin alone:
  Google, copy-paste and screen readers read margin-spaced spans as one
  run-together string (it showed up unspaced in search snippets).
- `VIEWPORT_ONCE` — `{ once: true, margin: '-80px' }`, the shared scroll-entrance
  trigger. `fadeUp` uses it; grids pass it as `viewport={VIEWPORT_ONCE}`, never an
  inline copy.
- `fadeUp(delay)` — scroll-triggered section entrance: `opacity 0→1`, `y 16→0`,
  `VIEWPORT_ONCE`, `SPRING_RISE` (`{ stiffness: 260, damping: 24 }`).
- `SPRING_RISE` also lifts the password card in (`GATE_RISE`, from 0.05s);
  `SPRING_POP` (`{ stiffness: 300, damping: 20 }`) pops its success tick in.
- **Never animate to `'transparent'`.** Motion can't interpolate the keyword, so
  the change snaps and logs a warning on every page. Use `var(--color-clear)` for
  see-through states, and animate `backgroundColor`, not the `background`
  shorthand (`NavbarButton`, `SocialLinkButton`).
- **Interaction feedback ceiling: ~300ms.** Hover/press/tap stays snappy.
  Longer Motion tweens are fine for section entrances/exits (hero crossfade,
  password-gate leave ~0.4–0.5s).
- `CONFIRM_SWAP` — `{ duration: 0.45, ease: EASE_OUT }` — a confirmation after
  a press (`CopyEmailButton`'s "Copied": the brand edge fading in). It's a state
  change, not press feedback, so it runs past the ceiling to be read; the press
  itself still snaps. `CONFIRM_RING` (0.9s, same curve) is the ring that runs
  out after it.
- `CONFIRM_LABEL` — `{ duration: 0.6, ease: EASE_OUT_SOFT }` — the label rolling
  "Email me" ⇄ "Copied". `EASE_OUT_SOFT` is the plain cubic ease-out
  (`[0.33, 1, 0.68, 1]`): on `EASE_OUT` 90% of the roll landed in the first
  160ms and it read as a blink; this gets there at about 330ms.
- `STROKE_ERASE` / `STROKE_DRAW` — swapping one stroked glyph for another
  (`CopyEmailButton`'s copy → tick): the old one erases along its outline
  (`pathLength` 1 → 0, 0.22s `EASE_IN` = `[0.55, 0, 1, 0.45]`), then the new one
  draws on (0 → 1, 0.32s `EASE_OUT`, from 0.2s). Each erased path drops to
  opacity 0 so its round cap leaves no dot.
- **Tweens by job** (all `EASE_OUT`): `FIELD_MORPH` 0.2s (floating label +
  notch), `GLOW_FADE` 0.3s (GlassGlow; ContactButton's edge layers, arc and
  ripple), `HOVER_FADE` 0.2s / `HOVER_RISE` 0.2s from 0.1s /
  `HOVER_IMAGE_FADE` 0.3s (project card hover), `POPOVER_IN` 0.2s /
  `POPOVER_OUT` 0.12s (the hero's preview cards), `DIALOG_OUT` 0.12s (the
  booking dialog closing; it opens on `SPRING_SNAP`), `COUNT_UP` 0.8s and `CELL_POP` 0.25s with
  `CELL_WAVE` (first cell at 0.1s, the rest over 0.2s), `BLUEPRINT_REAL` 0.35s with
  `BLUEPRINT_WAVE` (the library card: first component at 0.3s, then one every 0.14s; a thumb or tick follows its fill by 0.08s) and
  `BLUEPRINT_PLAY` (after 1s they keep being used, one every 0.6s),
  `HERO_BG_REVEAL` 0.24s, `FULLSCREEN_FADE` 0.2s / `DEVICE_SWITCH` 0.35s
  (live demos).
- **Waiting**: `SPINNER_WAIT_MS` 300 and `SPINNER_HOLD_MS` 500, through
  `hooks/useShowSpinner.ts` (the booking spinner, the gate's "Checking…").
- **Password gate**: `GATE_SHAKE` 0.5s (wrong password), `GATE_TICK` 0.4s
  (tick draws on), `GATE_SWAP` 0.2s on Motion's default ease (lock ⇄ error
  lock and its colour), `GATE_HOLD_MS` 800 (the tick holds), then
  `GATE_EXIT` 0.4s.
- **Distances** sit on a 4px scale, like spacing: `SHIFT_8` (a TextReveal
  word, the live-demo frame, a preview card's nudge), `SHIFT_12` (card grids,
  the project card's hover text, Back to top, the "Copied" label roll),
  `SHIFT_16` (`fadeUp`), `SHIFT_20` (the password card). Off it on purpose: `NAV_HIDDEN_Y` (150, the
  navbar starts below the screen), `SHAKE_X` (the lock's decaying shake, −8 → 3),
  and `BLUEPRINT_SWITCH_X` / `BLUEPRINT_SLIDER_X` (the library card's thumbs, in
  the drawing's own units).
- **Sizes** are named by job: `PRESS_SCALE` 0.97 (a pressed button or touch
  card), `CURSOR_PRESS_SCALE` 0.96, `POPOVER_SCALE` 0.97 (a preview card),
  `BLUEPRINT_PRESS_SCALE` 0.95 (the library card's drawn button),
  `DIALOG_SCALE` 0.98, `HERO_CTA_SCALE` 0.5, `CURSOR_LABEL_SCALE` 0.25,
  `CELL_SCALE` 0.6, `FIELD_LABEL_SCALE` 0.8 (the notch measures it too),
  `GATE_TICK_SCALE` 0.5, `GATE_SWAP_SCALE` 0.8, and the Contact ripple's
  `RIPPLE_FROM` / `RIPPLE_TO`.
- **Opacities** too: `LINK_HOVER_OPACITY` 0.75,
  `CONFIRM_RING_OPACITY` 0.7.
- **Motion blur**: `BLUR_SOFT` 4px (the "Copied" label roll, the cursor tag),
  `BLUR_REVEAL` 6px (a TextReveal word), `BLUR_CLEAR` 0px. Kept as px strings,
  not the CSS blur roles: Motion interpolates the filter string itself.
- **Hero entrance choreography** (seconds, timed to `TextReveal` at
  `TEXT_REVEAL_STAGGER`, 0.06s/word):
  statement `0`, CTA buttons `1.4` (as the last unit, "dark side", settles: it starts at 1.08s), navbar `1.8`. Plays once per session, the
  first time the visitor reaches the hero (`useHeroIntroPlayed`; only
  `HeroSection` marks it, so arriving on a case study first doesn't use it up).
  On other pages the navbar slides up on the first page of a visit only.

---

## Interaction Patterns

### Buttons — pick the right one (`Button.tsx` and `SpotlightButton.tsx` headers)

Every button renders `Button` (`buttons/Button.tsx`), the one base: `size` and
`variant` are its props, like a Figma main component's Size and Type.

- **`size`** (all 44px tall): `pill` (default: `btn-pill`, 16px each side,
  width follows the label), `icon` (44 × 44), `nav` (104 × 44, the desktop
  navbar), `full` (full width × 44).
- **`variant`**: `cta` (Book a call), `brand` / `dark` (Spotlight CTAs),
  `glass` (Echoes about me, Email me, View full screen),
  `surface` (compact navbar Contact), `back-to-top`, `sweep` (Unlock case
  study), `ghost` (Craft, Skills, the socials), `close`. Left out when a button
  draws its own fill (`ContactButton`'s layers).
- **`block`**: `flex` instead of `inline-flex`, for Close (in a plain block
  wrapper) and the full-width Unlock.
- **`as`**: the element, `m.button` by default; `m.a` for an outside address
  (Book a call, the socials), `m.create(Link)` for a site page
  (`SpotlightButton`).
- **`press`**: what a press looks like. `scale` (0.97 on `SPRING_SNAP`: Unlock,
  Back to top, Contact, the spotlight CTAs, View full screen) or `lift`
  (`HOVER_LIFT` on hover, plus the edge brightening on `glass`; see
  [Motion conventions](#motion)). Left out for the `ghost` / `close` icon
  buttons, which press with a colour change.
- **`spotlight`**: the cursor glow ([Cursor spotlight](#cursor-spotlight)):
  `SpotlightButton`, `BackToTop`.
- **Hover fill**: `brand`, `dark` and `back-to-top` also change fill one step
  on hover, under the glow (`HOVER_FILL` in `Button.tsx`: `primary-hover`,
  `spotlight-button-dark-hover`, `back-to-top-hover`). Mouse or trackpad only,
  instant in and out like the lift; the button's own fill returns on leave.
- **States**: `ghost` and `close` run their own default / hover / pressed
  colours ([State tables](#state-tables)); the icon's colour comes back through
  a function child, `{({ color }) => …}`.

Everything else passes straight through: Motion props (entrance, exit),
handlers, refs; a caller's own `transition`, `whileHover` or `animate` wins
over the ones `press` and the states set. What a press does, the text style
(`btn-label`, `link-label`, `text-caption`) and any effect that isn't a fill
stay in the component that uses `Button`:

- **Spotlight CTA** (radial cursor glow on a filled pill, navigates via `href`) →
  `SpotlightButton`, optionally wrapped in a named component for a fixed call
  site (`HomeButton`, `ViewAllProjectsButton` — these thin wrappers are
  intentional, keep them).
- **Icon / nav toggle** with discrete default/hover/pressed → the `ghost` or
  `close` variant (`NavbarButton`, `SocialLinkButton`, `CloseButton`).
- **One-off treatment** none of the above expresses (conic gradient, ripple) →
  bespoke component (`ContactButton` and its `compact` look). The Cal.com
  booking trigger + modal (`BookingButton`, `BookingDialog`) is its own feature
  in `components/booking/`.

`useButtonState` is the default/hover/pressed machine behind those states
(and the navbar `Logo`). Motion fires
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
`SpotlightLayer` paints the white radial for filled CTAs (`Button`'s
`spotlight` prop: `SpotlightButton`, `BackToTop`): an 80px circle of `--color-spotlight` fading to `clear`,
centred on the button until the pointer moves (`--mx`/`--my` default to 50%).
`GlassCard`'s `spotlight` (the capability cards) reuses the hook with its own
brand gradient: `--color-brand-glow`, sized to the card's farthest corner and
`clear` by 80% of it. It fades in over 0.3s `EASE_OUT` on a mouse enter and out
on leave; on touch it lights where the finger lands and fades when it lifts.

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

Every pill button takes its size from one Tailwind utility, `btn-pill`
(`globals.css`: `h-11 px-4`, 44px tall, 16px each side), through `Button`'s
`pill` size, never its own `h-11` and `px-*`; `btn-pill.test.ts` fails a
button that sizes itself. The other sizes are `Button`'s too: `nav` (`w-26
h-11`), `full` (`w-full h-11`, a centred label) and `icon` (`size-11`).

### Inventory

| Component | States | Size | File |
|---|---|---|---|
| `SpotlightButton`, `HomeButton`, `ViewAllProjectsButton` | `default` / `dark` variant; hover fill (`primary-hover` / `spotlight-button-dark-hover`) under the cursor glow; press `scale 0.97` | `btn-pill` (44 tall, 16 each side) | `buttons/SpotlightButton.tsx` |
| `BookingButton` (Book a call) | rest glow; hover lift; press drops the lift into the inset shadow | `btn-pill` | `booking/BookingButton.tsx` |
| `TestimonialsButton` (Echoes about me) | rest; hover lift + `border-hover` edge; press drops the lift (touch: `scale 0.97`) | `btn-pill` | `buttons/TestimonialsButton.tsx` |
| `.sweep-button` (Unlock case study) | rest; hover sweep; disabled at 50% while checking, after success or when rate-limited | `btn-pill`, full width | `auth/PasswordGate.tsx` |
| `ContactButton` | rest; hover arc ([below](#contact-button-arc)); press `scale 0.97` | `w-26` (104), `h-11` | `buttons/ContactButton.tsx` |
| `ContactButton compact` (compact navbar) | rest; press ripple; press `scale 0.97` | full width, `h-11` | `buttons/ContactButton.tsx` |
| `NavbarButton` | icon-button table; label or icon-only layout | `w-26` with label (`gap-2`), `size-11` icon-only; 24px glyph (Hugeicons Pro Duotone Rounded web-design-01 / -02) | `buttons/NavbarButton.tsx` |
| `SocialLinkButton` | icon-button table | `size-11`; 24px glyphs, Hugeicons Pro Duotone Rounded (linkedin-02, github, new-twitter); the GitHub glyph nudged 2px left and 1px down so the cat sits in the centre | `buttons/SocialLinkButton.tsx` |
| `CopyEmailButton` ("Email me", beside Book a call) | frosted pill, label then a copy glyph (Hugeicons Pro Duotone Rounded copy-01: a 0.4 faded square behind a 1.5 stroke). Hover lift + `border-hover` edge; a press drops the lift with a mouse and scales to 0.97 on touch, at `SPRING_SNAP` (like "Echoes about me"). A press copies the address (no `mailto:`; `execCommand` fallback); the label rolls to "Copied" over `CONFIRM_LABEL` (0.6s `EASE_OUT_SOFT`; y 12 → 0, blur 4px), the copy glyph erases along its outline (`STROKE_ERASE`) and a `foreground` tick-02, zoomed a third so it's as wide as the copy glyph, draws on (`STROKE_DRAW`); the other way round on reset, a `primary` edge fades in over `CONFIRM_SWAP` (0.45s `EASE_OUT`), and a 2px ring scales 7px out over `CONFIRM_RING` (0.9s); a polite status confirms. Back after 1.2s. Clipboard blocked both ways: `destructive` edge, ring and alert-02 glyph (drawn on the same way), and the label shows the address until the next press (no timer: on a phone it can't be selected, so a 2s flash would lose it). Reduced motion: crossfades only, no erase or draw, no ring | `btn-pill`, `gap-2`, 20px glyph; label and glyph centred, full width below `desk` | `buttons/CopyEmailButton.tsx` |
| `CloseButton` | close table | `size-11`, `border-2`, 20px glyph (Hugeicons Pro Solid Standard cancel-01) | `buttons/CloseButton.tsx` |
| `BackToTop` | hidden until 400px of scroll; hover fill (`back-to-top-hover`) under the cursor glow; press `scale 0.97` | `size-11` (44) icon-only; `lg:btn-pill` with label | `buttons/BackToTop.tsx` |
| `Logo` | default / hover / pressed SVGs, 80ms crossfade | `w-16 h-8` (64×32) | `nav/Logo.tsx` |
| `Navbar` (`GlassBar`) | the section in view is current | `w-118` (472) × `h-16` (64); compact `w-floating` (100vw − 32) up to `max-w-110` (440); `px-6 py-2`, `gap-4` | `nav/Navbar.tsx` |
| ToC item | default `muted-foreground`, `glass-border` rule; hover `foreground`, `border-hover` rule; current `foreground`, `primary` rule | `py-1.25`, `pl-3` (h2) / `pl-6` (h3), `border-l` | `nav/TableOfContents.tsx` |
| `FloatingLabelInput` | empty; focused; filled; error ([below](#floating-label-input)) | `px-3.5 py-3`, `pr-11` for the right slot, `rounded-field` | `auth/FloatingLabelInput.tsx` |
| Live-demo Web / Mobile switch | Web; Mobile | `p-0.5` track with a 1px `glass-border` edge; two equal columns (`grid-cols-2`), so both options take the wider label's width (71px at `xl`); `min-w-16 px-3 py-1` options, `rounded-thumb` thumb with `shadow-thumb` | `demos/LiveDemo.tsx` |
| Live-demo "View full screen" | touch phones only; press `scale 0.97` | `btn-pill`, `gap-2`, frosted pill (`glass`), 20px expand icon (stroke 1.5), `btn-label` | `demos/LiveDemo.tsx` |
| `ProjectCard` | mouse or trackpad from `tab`: rest shows the image only; hover or keyboard focus swaps in the hover image and fades in the blur, scrim, tags, title and description. Touch: tags inside the image, title and description below, press `scale 0.97` | `aspect-16/10`, `rounded-card`; overlay `p-6 gap-3`; touch text `pt-2.5 px-1` | `sections/ProjectCard.tsx` |
| `TextLink` | `content`: `text-primary`, underlined 4px below, breaks anywhere, hover 75% opacity (`PortableTextLink` adds the external-link icon). `action` (404, error page, the booking dialog's fallback): `btn-label text-primary`, underlined, no hover. `nav` ("View all projects" below `tab`): `link-label text-foreground`, hover and press `primary` | inline; nav `h-9 px-1.5` | `ui/TextLink.tsx` |
| `PreviewLink` (the hero statement's links) | `foreground`, bold on the light statement, no underline or icon. Mouse or trackpad hover (after 40ms) or keyboard focus opens a card; it closes 120ms after the pointer leaves both, or on Escape, a press elsewhere, scroll or resize. On touch (phones, tablets) the first tap opens the card instead, a tap outside closes it, and a tap on the card or the link again follows it. Card: `bg-surface-blur` glass with `shadow-glass-card`. Enters `opacity 0, scale 0.97, y ∓8` over 0.2s `EASE_OUT`, leaves in 0.12s. Below the link, above it when there's no room, 16px clear of the viewport | card `p-4 gap-3`; 8px bridge to the link | `sections/PreviewLink.tsx` |
| `LibraryLink` (hero "ship") | A `PreviewLink` to ui.ily2a.net: logo, `ily2a/ui`, one line, and five components drawn as dashed blueprints that turn real one by one (`BLUEPRINT_WAVE`), then keep being used in turn while the card is open (`BLUEPRINT_PLAY`): the button swaps "Ship it" and "Shipped", the switch, checkbox and radio go off and on, the slider moves. All real and still under reduced motion | 40px logo; drawing as wide as the header | `sections/LibraryLink.tsx` |
| `GitHubLink` (hero "dark side") | A `PreviewLink` to GitHub: avatar, handle, contributions counting up over 0.8s, the weeks with commits (up to 26; empty weeks dropped) as squares that share the card's width, fading in one by one (`contribution-0…4`). A plain link when GitHub gives no data | 40px avatar; square cells at `gap-0.75` | `sections/GitHubLink.tsx` |
| Skip link | hidden until keyboard focus, then fixed at `top-4 left-4` | `px-4 py-2`, `rounded-control`, `bg-background`, `btn-label text-primary` | `app/layout.tsx` |
| `BookingDialog` | loading (spinner); error (open in a new tab); loaded | up to `max-w-215` × `max-h-200` | `booking/BookingDialog.tsx` |
| `.booking-spinner` | spinning; still at 50% opacity under reduced motion | `size-8`, `border-2` | `app/globals.css` |
| `SmoothCursor` | dot; label pill; press `scale 0.96` | dot 16; pill 120×36 | `effects/SmoothCursor.tsx` |
| `StatRow` (case studies) | one state; no stats, no row. A stat with a link keeps the figure, underlines the label, and the whole figure is the hit area; mouse hover fades it to 75% | up to three `heading-display text-foreground` values over `text-caption text-muted-foreground` labels at `gap-1`; always three columns (two stats fill the first two) at `gap-4 → tab:gap-8`, between the header and the cover | `app/craft/[slug]/page.tsx` |
| `Tag` | one state. `outline` (capability cards' skills and tools); `brand` (project cards, the case-study sidebar) | `rounded-chip`, `px-3 py-1.25`, a 1px edge, `text-tag` (13px, 14px from `xl`): both variants are the same size, about 30px tall (32 from `xl`). `outline`: `tag-border` edge, `foreground`; tool tags add a 16px logo at `gap-1.5`. `brand`: `bg-primary` under a `clear` edge, `text-primary-foreground` | `ui/Tag.tsx` |

### State tables

Icon buttons (`Button`'s `ghost` variant, `STATES.ghost` in `Button.tsx`:
`NavbarButton` and `SocialLinkButton`):

| State | Border (1px) | Fill | Icon and navbar label | Shadow |
|---|---|---|---|---|
| default | `clear` | `clear` | `on-icon-button` | none |
| hover | `icon-button-border-hover` | `clear` | `on-icon-button-hover` | none |
| pressed | `icon-button-border-pressed` | `card` | `on-icon-button-pressed` | `--shadow-icon-pressed` |

`CloseButton` (`Button`'s `close` variant):

| State | Border (2px) | Fill | Glyph | Shadow |
|---|---|---|---|---|
| default | `close-button-border` | `close-button` | `on-close-button` | none |
| hover | `close-button-border-hover` | `close-button-hover` | `on-close-button-hover` | none |
| pressed | `close-button-border-pressed` | `close-button-pressed` | `on-close-button-pressed` | `--shadow-close-pressed` |

Both swap to hover with `INSTANT` and press with `SPRING_SNAP`. Each role's
amethyst step is in [Component roles](#component-roles).

### Contact button arc

`ContactButton`'s hover is a lit edge, not a fill. The pill has a `card`
base, then four copies of `conic-gradient(from var(--ca), clear 249deg,
brand 249.6deg)`: sharp, blurred, and both again rotated 180°, so the
light shows on two opposite corners with a glow. A 1px inset
(`rounded-control-inset`, `card` → `background` top to bottom) covers the
middle, leaving only the edge lit. On mouse enter the layers fade in and
`--ca` turns from 62° to 224°, both over 0.3s `EASE_OUT`; mouse leave runs it
back. Reduced motion skips both. The angle is written straight to the CSS
variable, never through React state.

The `compact` look (the compact navbar) has no arc. A tap drops a `ripple` circle at the
touch point that grows from 0.4× to 4× while fading from 35% to 0 over 0.3s
`EASE_OUT`.

### Card anatomy

- **Testimonial card** (`GlassCard grid`, `TestimonialsSection`): a 44px avatar (`size-11`,
  `rounded-full`, `img-outline`) beside the name (`text-testimonial-name`)
  and role (`text-testimonial-role`, `muted-foreground`) at `gap-3`, then the
  quote in `text-body-card`. Cards marked `wide` in `data/testimonials.ts`
  span the full row (`col-span-full`).
- **Capability card** (`GlassCard grid`, `CapabilitiesSection`): a 40px icon (`size-10`) beside a
  `heading-sub` title at `gap-3`, then a 6px divider bar (`h-1.5`,
  `rounded-full`) fading left to right into `clear`. Each card has its own
  divider: Product Design and Skills `divider-light-1` → `divider-light-2`,
  Design Engineering `divider-deep-*`, Tools `divider-mid-*`. The description is
  `text-body-card text-primary`.
- **Skill row**: a 52px label slot (`w-13`, `px-3 py-1.25`,
  `text-skill-label text-primary`), then the tags at `gap-4`. The padding leaves
  28px for the label, so "Design" already runs past it into the gap. Keep
  labels to one short word, or widen the slot for anything longer.
- **Contact detail row**: a `text-caption` label over the value
  (`text-body-strong`), with its icon button on the right at `gap-3`. Each
  row keeps a 1px `clear` bottom edge (no visible hairline, the spacing stays), none under the last. The rows are the
  profiles (LinkedIn, GitHub, X); the email is "Email me" (`CopyEmailButton`)
  beside Book a call, stacked under it until `desk`.

### Floating label input

The label sits 14px from the left (`left-3.5`, level with the field's `px-3.5`
text; the notch geometry's `LBL_LEFT` matches), centred vertically. When
the field is focused or filled it moves to the top edge and scales to 0.8
(0.2s `EASE_OUT`). The SVG border leaves a notch for it from 10px (14 − 4)
to 14 + label width × 0.8 + 4, so the gap clears the scaled label by 4px on
each side. The label is `muted-foreground` at rest, `primary` when focused and
`destructive` when invalid. The border is `field-border` at rest,
`field-border-focus` when focused, and `destructive` when invalid.

---

## Design file

The Pencil design file (kept outside the repo) mirrors this document. Its
variables use the code's token names, so a value has the same name in both:

- **Colour:** the same two [layers](#tokens) under the same `--color-*` names:
  every primitive (alpha steps included) and every role, with each role
  pointing at its primitive, and no raw hex. Components and pages bind roles
  only; primitives are bound on the Colours page's swatches and nowhere else.
  See-through stops use `clear`.
- **Backgrounds:** the three WebGL backgrounds are the site's shaders, ported to
  Pencil shader fills, so they animate in the file too. Their colour uniforms
  are bound to roles; the hex defaults in the shader
  files are only fallbacks ([WebGL Backgrounds](#webgl-backgrounds)). The event
  horizon there is the site's, in three dimensions, without its soft glow. The
  contact and testimonials sections use the `section-*` roles, as on the site.
- **Same names as the code** since 2026-12-22: the older ones (`surface`,
  `text-primary`, `brand`, `hero-door-*`…) are gone from the file.
- **File-only tokens:** a few things exist only in the file, and the Colours
  and Radius pages mark them: `contact-button-glow` (the Contact arc's glow,
  which CSS draws as a blurred copy of the arc), the documentation pages'
  `doc-glow*` washes, `doc-outline` and `doc-bar`, and the radii below.
  `text-subtle` (`ink-600`) is the component library's: the file uses it for
  the library's pages and the image placeholder.
- **Type:** each class is four variables, `<class>-size/-weight/-leading/-tracking`.
  Sizes and tracking switch on a `breakpoint` theme with the code's steps
  (`xl` … `base`), and each page frame sets its own breakpoint. Sizes and
  leadings point at the type scale's primitives (`text-11` … `text-48`,
  `leading-115` … `leading-170` as ratios, `leading-none`), weights at
  `weight-*`. Tracking stays a px number per breakpoint (Pencil spaces letters
  in px, the code in em), and three derived values stay raw: the floated
  field label (12.8, the label's 0.8 scale), inline code (0.85em of its line)
  and the booking notice's 1.43 (20px on 14px).
- **Outlines:** ring and image-outline strokes read `focus-ring-width` (2) and
  `image-outline-width` (1), beside `focus-ring-offset` (3).
- **Spacing:** every padding and gap is a `space-N` variable, N being the
  Tailwind step (`space-1.5` = `p-1.5` = 6px). `focus-ring-offset` (3px) is
  the one value off the scale.
- **Radius:** the primitives and roles of each `--radius-*`, plus three the
  file needs: `radius-full` (the `full` keyword, 9999), `radius-focus-control`
  (`radius-11`: a control's 8px plus the 3px ring offset, which the browser
  works out on the site) and `radius-doc-bar` (the spacing page's bars). The
  phone's two radii change with the breakpoint, like the phone.
- **Blur:** the primitives and roles of each `--blur-*`, bound on every
  background blur (the layer's blur radius). One file-only role:
  `blur-ladder-flat` (`blur-16`), because Pencil has no progressive blur, so
  one 16px layer stands in for the project card's seven-step hover ladder.
- **Components:** pages are built from component instances, with a variant for
  each state in the tables above.
- **Pages:** drawn at 1440, 730 and 390 wide, and 900, 1024 and 844 tall. The
  live-demo phone follows the screen height, so it's drawn at the size those
  heights give (343, 375 and 317px screens).

Pencil can't draw a few things: borders take no layout space (bordered pieces
read 1px tighter a side), and there's no baseline alignment, `text-balance`
or negative shadow spread. There's no rich text either, so the hero statement
is one text node per line, broken where `text-balance` breaks it at that
width, with the bold "dark side" as its own node. The hero's one-third
placement is a 600px-tall centred area on the 900px frame (the 730 and 390
frames are top-aligned, like phones on the site).

---

## Layering (z-index)
Fixed overlays stack in this order, lowest first. Page layers are tokens
(`--z-index-*` in `globals.css`, used as `z-<role>`); a component's own
stacking order uses the plain steps `z-0` to `z-10`. The design-token test
refuses arbitrary z-indexes and bare steps above 10.

| Layer | z | Where |
|---|---|---|
| Background behind page content | `-z-10` | `BlackHole`. Its parent must be a stacking context (`MessagePage` adds `isolate` to its `<main>` when given a `background`, as the 404 is; the gate has its own `z-gate`), or the body background paints over it |
| In-flow stacking inside a component | `z-1`–`z-10` | text over spotlights, card overlays |
| Floating nav, Back to top, hover card | `z-float` (50) | `FloatingNav`, `BackToTop`, the hero's preview cards (portalled to `body`) |
| Password gate | `z-gate` (200) | `PasswordGate` |
| Booking dialog, skip link | `z-dialog` (9999) | `BookingDialog`, `layout.tsx` |
| Custom cursor | `z-cursor` (10000) | `SmoothCursor` — always on top, so it stays visible over the dialog |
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
  `aria-label` (Close, Back to top on phones, the social links).
- **Colour never works alone.** A red field comes with a message
  (`.text-form-error`); links in prose are underlined (`PortableTextLink`), not
  just brand-coloured.
- **Images.** Content images get real alt text (Sanity `alt`, falling back to
  the caption or title); decorative ones get `alt=""` (the logo, capability
  icons, the `ProjectCard` hover image).
- **Reduced motion is first-class.** `MotionConfig reducedMotion="user"` plus
  `usePrefersReducedMotion` for imperative cases. Spinners, skeleton pulse, and
  WebGL RAF loops all branch on `prefers-reduced-motion` (static frame when set).
- **Focus visibility.** `:focus-visible` → `ring` outline,
  `--focus-ring-width` (2px) at `--focus-ring-offset` (3px).
  The ring follows the element's own `rounded-*` corners; elements with no radius
  (text links, ToC) get `radius-focus` (4px) from a `@layer base` rule. Keep that rule in the
  base layer: unlayered, it overrides every `rounded-*` utility while focused.
  Sections that receive programmatic focus from the floating nav use an inset
  ring (`--focus-ring-offset-inset`, -4px) so it doesn't extend off-screen. A ToC link moves
  focus to its heading (`tabIndex={-1}`), so keyboard users see the ring land
  there; mouse clicks show none (`:focus-visible`). Inside a live
  demo (`.demo-scope`) the ring takes that demo's `--demo-accent` colour.
- **Inputs deliberately suppress the native focus ring** (`outline: none` on
  `:focus-visible`) — focus is instead indicated by the animated SVG
  `NotchedBorder` *inside* `FloatingLabelInput.tsx` (`field-border` stroke,
  `field-border-focus` on focus, `destructive` on invalid; animated with `EASE_OUT`
  over 0.2s). Do not restore the native ring on inputs. High Contrast is the
  exception: there an SVG keeps its own colours while the rest is repainted, so
  the border takes `CanvasText` and focus shows the system's outline
  (`focus-visible:outline-hidden`, a see-through outline Windows paints).
- **High Contrast (Windows forced colours) keeps every focus and state.** It drops
  shadows and our colours. An SVG stroke that draws an edge takes
  `forced-colors:stroke-[CanvasText]`. A button that's only a fill takes
  `forced-colors:border`, or it reads as plain text: `Button`'s filled looks and
  Contact have it. A gradient (`cta`, `sweep`) also takes
  `forced-colors:bg-[Canvas]`: the system has no colour to repaint there, so the
  label would stand straight on the scene. A state shown only by colour, like the
  navbar's current section, gets a bar in `Highlight` on `after:`, with
  `forced-color-adjust-none` on the bar alone (on the button it would undo the
  system's text colours). These system colours under `forced-colors:` are the
  user's theme, so the token test lets them through. Check with Playwright's
  `forcedColors: 'active'`.
- **Explicit `role="list"`** on `<ul>` with `list-style: none` — Safari+VoiceOver
  strips the implicit role, so it's re-declared on purpose (eslint scoped to allow
  it). Don't "fix" these.
- Skip-to-content link, `lang="en-GB"`, axe target WCAG 2.0/2.1/2.2 AA
  (`npm run a11y` on every page in the sitemap, locally and in CI).
- Contrast is a test: `src/constants/__tests__/contrast.test.ts` holds each colour pair
  to 4.5:1 for text and 3:1 for edges, focus rings and state fills. A new colour that
  carries text or a control's edge gets its pairs there.
- 6px custom scrollbar in `scrollbar` (white at 10%), `scrollbar-hover` (15%) on hover.

---

## WebGL Backgrounds

Three WebGL scenes, `HeroDoor`, `BlackHole` (behind the 404 and the password
gate) and `EventHorizon` (inside the contact card), run on `SceneBackground` and
share `useWebGLBackground`: pauses
RAF when off-screen, tab-hidden, or modal-occluded (via the framework-agnostic
`modal-store`); honors reduced motion; rebuilds on GL context loss. DPR is
capped at 1.5 (`MAX_DPR`), and each scene caps its canvas: `HeroDoor` at 1.9
million pixels, `BlackHole` at 1 million, `EventHorizon` at 520,000. Colours come from
the `tokens.ts` mirror of their roles (`SCENE`) →
`hexToRgbNormalized` (`lib/color.ts`), since CSS vars can't reach shader uniforms.
Resolution uniforms are in drawing-buffer pixels, the unit `gl_FragCoord` counts in.
The hero's scene is a glass door shaped like the logo's "2" on a night
horizon, its light running over the ground. The door places itself from the
`data-hero-text` column: beside the text or under it, whichever lets it
stand taller. Its shader (`hero-door-shader.ts`) takes over a second to compile
on a first visit, so it runs on `createAsyncShader` (`lib/async-shader.ts`)
through `SceneBackground`: it never asks about the program until the browser
says it has compiled, so the page stays usable meanwhile. The canvas joins the page only
once its first frame is done, which a fence reports without waiting.
The black hole, from the component library, stands right of the words, or under
them when there's less than 150px there, and dims behind them.
The event horizon is in three dimensions: each pixel's ray bends round the hole,
through a disc with real thickness and a belt of solid shards. It turns on its own
and ignores the pointer. It stands between the headline and the links, or among the
links once they stack, and dims towards the words. It runs on `createGlowShader`
(`lib/glow-shader.ts`), which has `createAsyncShader`'s contract, blends each frame
into the ones before it so no grain shows, and adds the glow. Held still, it's 24
frames averaged into one (`stillFrames`). It costs more than a flat scene, about 5 ms a
frame at the card's size on built-in graphics, so keep it to a card, not a full screen.
All three draw at most every other frame on 120 and 144 Hz screens
(`maxFps: 90`). With no graphics card (the
renderer's name says so), or after 8 frames in a row over 120ms, they hold still,
fully open, like under reduced motion.
Hero shows a CSS gradient placeholder (the others, the page background) until the first frame, then crossfades —
no late pop-in, and a graceful fallback if WebGL never paints.
Without WebGL (hardware acceleration off, a blocklisted GPU, a VM) `setup`
throws; the hook catches it and leaves that background empty, so the section
around it (the contact card, the hero) stays instead of reaching an error
boundary.

A section's own background only sets it apart, it isn't a picture: `SectionDusk`,
CSS only, draws a hairline along the top with a faint violet haze under it
(contact), and the same along the bottom when `closed` (testimonials).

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
- `stats` (up to 3) is the row under the header: how big the product is, or a
  measured result. Keep the hedges (`+`, `~`) and never round up. A stat may
  carry a link: the label is underlined, and the number and label go there.

---

## Don'ts

The code don'ts from the sections above, in one place. Each one is explained
in its section; copy rules stay under [Voice & Copy](#voice--copy).

**Code style**
- Hex in components (only `tokens.ts`, and only where CSS can't reach)
- A primitive in a component (`amethyst-400`, `radius-8`, `AMETHYST`, `INK`),
  an opacity modifier (`bg-surface/35`), `transparent`, or Tailwind's own
  palette and radii; a brand colour inside a component without its own role
- Raw `text-[NNpx]`; arbitrary px spacing, even inside `calc()` (use
  `--spacing(n)` or a role)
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
- **Diff:** no hex, primitive, raw px or new radius in components;
  `npm test` passes (`design-tokens.test.ts` and `tokens.test.ts` cover the
  tokens); a new or renamed token is in the design file too; `npm run build`,
  then `npm run a11y`, for anything visible.
