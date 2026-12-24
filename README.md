# ily2a.net

Personal portfolio and case study site for Ily Ameur — design engineer. Built with Next.js, TypeScript, Sanity CMS, and Tailwind CSS v4.

## Stack

| Layer | Technology |
|---|---|
| Language | TypeScript (strict mode) |
| Framework | Next.js 16 (App Router) |
| UI | React 19 + Motion (`motion/react`, LazyMotion) |
| Styling | Tailwind CSS v4 (semantic type classes in `globals.css`; see design.md) |
| CMS | Sanity v7 (hosted Studio at `/studio`) |
| Booking | Cal.com booking page in an iframe dialog (no Cal.com SDK) |
| WebGL | Raw WebGL2, no library |
| Font | Satoshi via `next/font/local` (self-hosted) |
| Analytics | Vercel Speed Insights + Analytics |
| Runtime | Node.js 26 (`engines` in `package.json`; keep the Vercel project setting on 26.x to match) |

## Pages

- `/` — Hero, featured projects, testimonials, capabilities, contact CTA
- `/craft` — Full project gallery
- `/craft/[slug]` — Individual case study with rich text, media, live demos, and Figma prototype embeds
- `/studio` — Sanity Studio (content management)
- `/api/revalidate` — On-demand ISR revalidation webhook (triggered by Sanity)
- `/api/unlock` — Password gate unlock endpoint for protected case studies

## Getting Started

### 1. Install dependencies
```bash
npm install
```

### 2. Set up environment variables

Create `.env.local` at the project root:
```env
# Sanity (Studio + content fetch)
NEXT_PUBLIC_SANITY_PROJECT_ID=your_project_id
NEXT_PUBLIC_SANITY_DATASET=production

# Sanity → /api/revalidate webhook signing secret (must equal the webhook's
# Secret field in Sanity; Sanity signs each publish event with it)
SANITY_WEBHOOK_SECRET=your_webhook_secret

# Password gate for protected case studies (compared at /api/unlock)
CASE_STUDY_PASSWORD=your_shared_password

# Optional — site URL override (defaults to https://ily2a.net for canonical/OG)
NEXT_PUBLIC_SITE_URL=https://ily2a.net

# Optional — Sanity read token (server-side only). The dev server needs it to
# show drafts, so unpublished case studies can be previewed before publishing.
# The public published-content fetch doesn't use it.
SANITY_API_READ_TOKEN=your_sanity_read_token

# Optional — Sanity API version (defaults to a pinned date in src/sanity/env.ts)
NEXT_PUBLIC_SANITY_API_VERSION=2026-03-13
```

`NEXT_PUBLIC_SANITY_PROJECT_ID` and `NEXT_PUBLIC_SANITY_DATASET` are required — [src/sanity/env.ts](src/sanity/env.ts) throws on first import if either is missing, so misconfiguration fails fast with a clear message rather than surfacing as an opaque runtime error later.

### 3. Run the dev server
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts
```bash
npm run dev         # Dev server with Turbopack
npm run build       # Production build
npm start           # Start production server
npm run lint        # Run ESLint
npm run typecheck   # Type-check with TypeScript 7 native (`@typescript/native`)
npm test            # Run Vitest once
npm run test:watch  # Run Vitest in watch mode
npm run drift       # Compare the tokens with the component library's (needs its folder beside this one)
npm run a11y        # Run axe on every page in the sitemap, in Chrome (WCAG 2.0/2.1/2.2 AA)
```

`npm run typecheck` uses TypeScript 7 via `@typescript/native`. `npm run build` still type-checks with TypeScript 6 (`typescript` → `@typescript/typescript6`) because Next.js needs the classic `typescript/lib/typescript.js` API, which TypeScript 7 does not ship. The project enables `noUncheckedIndexedAccess` on top of `strict`.

`.npmrc` passes `--no-experimental-webstorage` to Node for every npm script. Node 26 otherwise exposes an experimental `localStorage` global that a Sanity dependency touches during server rendering, which prints a warning on every build. npm *replaces* `NODE_OPTIONS` with this value rather than adding to it, so any other Node flag (for example `--max-old-space-size`) has to go on the same `node-options` line, space-separated. Setting it in the environment or the Vercel dashboard has no effect on npm scripts.

`npm run a11y` runs after `npm run build`. It uses the server on port 3000 if one is running, and otherwise starts the built site there (`A11Y_PORT` picks another port). It drives the installed Chrome, or the browser at `CHROME_PATH`. CI (`.github/workflows/ci.yml`) runs it on every push with lint, the types, the tests and the build. CI needs three repository secrets: `HUGEICONS_LICENSE_KEY`, `NEXT_PUBLIC_SANITY_PROJECT_ID` and `NEXT_PUBLIC_SANITY_DATASET`.

## Project Structure
```
src/
├── app/                  # Next.js App Router pages & API routes
│   ├── page.tsx          # Home page
│   ├── layout.tsx        # Root layout
│   ├── fonts/            # Satoshi .woff2 files, read by next/font/local in layout.tsx
│   ├── error.tsx         # Error boundary page
│   ├── loading.tsx       # Loading UI
│   ├── not-found.tsx     # 404 page
│   ├── manifest.ts       # Web app manifest (/manifest.webmanifest)
│   ├── sitemap.ts        # Sitemap (prerendered; the publish webhook refreshes it)
│   ├── craft/            # Project gallery + dynamic case study pages
│   ├── api/
│   │   ├── revalidate/   # On-demand ISR revalidation webhook
│   │   └── unlock/       # Password gate unlock endpoint
│   └── studio/           # Embedded Sanity Studio
├── components/           # React components (grouped by role or feature)
│   ├── auth/             # Password gate + its floating-label input
│   ├── backgrounds/      # WebGL effect backgrounds
│   ├── booking/          # Cal.com booking trigger + dialog
│   ├── buttons/          # Button and CTA components
│   ├── effects/          # Cursor, glass, spotlight, text-reveal effects
│   ├── errors/           # SilentErrorBoundary for decorative subtrees
│   ├── nav/              # Navbar, floating nav, logo, ToC, scroll helpers
│   ├── portable-text/    # Sanity Portable Text renderers
│   ├── providers/        # App-level providers (motion, analytics)
│   └── sections/         # Home page sections + ProjectCard
├── demos/                # Live coded demos embedded in case studies (catalog, registry, device frames)
├── sanity/               # env, client, live fetch, GROQ queries, image helpers, schemaTypes, structure
├── lib/                  # API route security, scroll, color, modal store, …
├── hooks/                # Custom React hooks
├── data/                 # Static data (testimonials.ts)
└── constants/            # animations, layout, site, tokens (JS mirrors of globals.css)
```

## Content Management

Case studies are managed in Sanity. Each document includes:

- **Meta** — title, slug, client, role, timeline, platform, industry, short description, tags, unique display `order`, `coverImage` (+ required alt), `cardImageDefault` / `cardImageHover`, `isPasswordProtected`
- **Context** — brief, problem statement, goals, UX strategy (rich text)
- **Content** — flexible body blocks (text, images with required alt / optional caption, and **Live demo** blocks), Figma embed URL

### Live demos

Coded, interactive prototypes (Lean onboarding, BARE planner, MyFridays donor, and three from the component library) live in [src/demos/](src/demos/), with their assets in `public/demos/`. [catalog.ts](src/demos/catalog.ts) lists each demo's id, title, frames (phone / browser) and design size; it has no React imports, so the Studio's **Live demo** block reads it to build its picker. [registry.tsx](src/demos/registry.tsx) maps each id to a lazily loaded component (the build fails if an id has no component), and [LiveDemo.tsx](src/demos/LiveDemo.tsx) renders it in a device frame once it nears the viewport. On touch phones a **View full screen** button lifts the same frame (no remount, so you keep your place) to fill the screen without the bezel; an X, Escape or Android's back gesture closes it. To add a demo: build it under `src/demos/<id>/`, add it to the catalog and the registry, then place a Live demo block in the case study. The library's demos ([src/demos/library/](src/demos/library/)) are frames onto `ui.ily2a.net/embed/…`, so a change to them ships from the library; in development they load from its dev server on port 3100.

To manage content, visit `/studio` in the browser or run the Sanity Studio locally:
```bash
npx sanity dev
```

Deploy schema changes:
```bash
npx sanity@latest schema deploy
```

### Data fetching: request-time vs build-time

GROQ queries live in [src/sanity/lib/queries.ts](src/sanity/lib/queries.ts). Content is read through two helpers in [src/sanity/lib/live.ts](src/sanity/lib/live.ts), and picking the right one matters:

- **`sanityFetch` / `fetchSanityList`** — request-time. Backed by next-sanity's `defineLive`, which calls `draftMode()` internally for live preview. Use these from page components, `generateMetadata`, and route handlers — anywhere that runs inside a render/request context. `<SanityLive />` is mounted in the root layout in **development only** (it forces dynamic rendering); production content updates go through the ISR webhook. On `npm run dev`, `sanityFetch` also reads the `drafts` perspective (with `SANITY_API_READ_TOKEN`), so unpublished case studies can be previewed before publishing; production builds always serve published content.
- **`fetchSanityListStatic`** — build-time. Queries the plain published client directly. Use this from `generateStaticParams` and `sitemap`, which run at build with **no request**: calling the live fetch there throws `next-dynamic-api-wrong-context` because `draftMode()` isn't available. Don't reach for the live fetch in those functions. Its requests carry the same `sanity` cache tag, so the publish webhook refreshes the sitemap along with the pages.
- **`SanityImage`** ([src/sanity/lib/SanityImage.tsx](src/sanity/lib/SanityImage.tsx)) — `next/image` with Sanity's image CDN as the loader. Pass `urlFor(image).url()` (no width: the loader sets `w`, `q`, `fit=max`, `auto=format` per srcset width), so images come straight from the original upload at every DPR. Use it for every Sanity image; `next.config.ts` has no `remotePatterns`, so the default optimizer would reject `cdn.sanity.io`.

## Components

Each interactive component's states, size and anatomy are in [design.md › Components](design.md#components).

**Layout & Navigation**
- **FloatingNav** — fixed bottom navbar with spring animation
- **Navbar** / **NavbarButton** — the glass bar inside FloatingNav (pinned to the bottom of the screen); highlights the section in view
- **Glass** — the site's two glass materials: `GlassCard` (in-page cards and the hero's preview cards: glass-border edge, `backdrop-blur-glass` (32px) / saturate 180%, `shadow-glass-card`; `overlay` for the darker floating fill, `grid` for the testimonial and capability cards' padding and lighter phone blur, `spotlight` for the capability cards' brand glow, drawn by the client-side `GlassGlow` so `GlassCard` still renders in server components) and `GlassBar` (the navbar: `bg-surface-glass`, `backdrop-blur-bar` (20px) / saturate 300, fixed `h-16` + `rounded-card`; caller sizes it via `className`), plus `GLASS_BAR` for the cursor; see design.md
- **Logo** — animated logo mark
- **BackToTop** — scroll-to-top utility

**Home Page Sections**
- **Section** / **SectionHeader** — every section's shell (page gutter, vertical padding, the centred column; `background` for a WebGL layer behind it, `clearNav` for the last section's room under the navbar) and its title over a one-line description; used by the four sections below and the loading skeleton
- **HeroSection** — hero with entrance animations (played once per session); in the statement, "ship" links to the component library (**LibraryLink**) and "dark side" to GitHub (**GitHubLink**), each with a preview card (**PreviewLink**)
- **CraftSection** — project grid: the four featured projects on the home page, every project on `/craft`
- **CapabilitiesSection** — services / capabilities list
- **TestimonialsSection** — client testimonials grid
- **ContactSection** — contact card: Book a call CTA with "Email me" beside it (copies the address; no `mailto:`), then LinkedIn, GitHub and X rows; `EventHorizon` behind them and `SectionDusk` behind the section

**Project Cards**
- **ProjectCard** — with a mouse or trackpad from 730px up, a hover card with blur overlay and image swap; phones and touch tablets get the phone layout (tags in the image, title and description below)

**UI** (`components/ui/`)
- **TextLink** — the text link in three kinds: `action` (404, error page, the booking dialog's fallback), `content` (links in case-study copy, via PortableTextLink) and `nav` (Craft's "View all projects" below `tab`); `as` picks the element (`Link`, `button`, a Motion link)
- **Tag** — a short label on a `rounded-chip`: `variant="outline"` (capability cards' skills and tools) or `"brand"` (project cards, the case-study sidebar); `as="li"` in a list
- **ArticleImage** — a case-study image, the cover and every image in the body: `SanityImage` across the article column at the image's own ratio (`ARTICLE_IMAGE_SIZES`), `rounded-image` and `img-outline`, with Sanity's LQIP blurred until it loads; `preload` for the cover

**Forms**
- **FloatingLabelInput** — text input with floating label animation, used by the password gate

**Buttons & CTAs**
- **Button** — the one base every button renders: `size` (`pill` default, `icon`, `nav`, `full`; all 44px tall) and `variant` (the fill and border) as props, `as` for links, `press` (`scale` or `lift`) for the press feedback, `spotlight` for the cursor glow, and the `ghost` / `close` variants' default / hover / pressed colours; other Motion props and handlers pass through, and each button below keeps its own behaviour
- **SpotlightButton** — animated CTA link with a cursor spotlight (`href` required; `default`, `dark` variants)
- **HomeButton** — "Home" CTA on case-study pages, extracted from SpotlightButton
- **ViewAllProjectsButton** — "view all projects" CTA, extracted from SpotlightButton
- **ContactButton** — navbar trigger that scrolls to the contact section: the desktop pill with its conic edge, or `compact` (the compact navbar's full-width bar with a tap ripple)
- **CopyEmailButton** — "Email me", the frosted pill beside Book a call in the contact card: a press copies the address (Clipboard API, then an `execCommand` fallback), rolls the label to "Copied", erases the copy glyph and draws a tick on and runs a ring out (Hugeicons glyphs; the confirmation runs slower than the press: the label rolls at `CONFIRM_LABEL`, 0.6s on a soft ease-out, and the edge fades at `CONFIRM_SWAP`), then resets after 1.2 s; if both copy routes fail the label shows the address and keeps it until the next press
- **SocialLinkButton** — icon link to a social profile (`network="linkedin" | "github" | "x"`)
- **TestimonialsButton** — hero CTA that smooth-scrolls to the testimonials section

**Booking** (`components/booking/`)
- **BookingButton** — a link to the Cal.com booking page (in the server HTML; modified clicks open it in a new tab) that a plain click opens in a dialog (a plain iframe; the page's theme comes from the Cal.com account settings); owns the open/close orchestration, scroll-lock, focus trap, dynamic iframe height, and a 15 s load-timeout fallback that surfaces an "open in new tab" link if the embed fails. Each open remounts the iframe (`iframeKey`) so a reopen during the exit animation still gets a fresh `onLoad`. Cal.com `postMessage` close/height events are parsed via [cal-embed-message.ts](src/lib/cal-embed-message.ts) (`fullType` from the current embed SDK and legacy `type` payloads)
- **BookingDialog** — presentational booking dialog (backdrop, framed card, spinner / error fallback, Cal.com iframe); render-only, portaled by BookingButton

**Visual Effects**
- **SmoothCursor** — custom cursor with tight spring tracking (`SPRING_CURSOR`); expands to a labeled pill on `data-cursor-label` hover (desktop pointer only; off when `prefers-reduced-motion` and in the embedded Studio)
- **SpotlightLayer** — radial-gradient overlay painted at the `--mx` / `--my` position that `useSpotlight` tracks; the visual half of the cursor-spotlight effect, co-located so the gradient radius/color live in one place (drawn by Button's `spotlight` prop: SpotlightButton, BackToTop)
- **SceneBackground** — what the three shader scenes share (`Scene`: a shader, its colours and where its subject stands): compiled without blocking the page by `createAsyncShader` (or the scene's own `create`), placed beside or under the `data-hero-text` words, DPR capped at 1.5 for mobile INP, the canvas capped per scene, and the loop at every other frame on 120 and 144 Hz screens. Without a graphics card, or after 8 slow frames in a row, it holds one still frame (`stillFrames` averaged into one, for a scene that blends them). A CSS cover shows until the canvas has finished its first frame (`onFirstFrame`), then crossfades out — avoids a late background pop-in on cold load and stays visible as a fallback if WebGL never renders
- **HeroDoor** — the hero's scene: a glass door shaped like the logo's "2" on a night horizon (shader in `hero-door-shader.ts`), up to 1.9 million pixels
- **BlackHole** — the scene behind the 404 and the password gate, from the component library: a black hole over a glittering plain (shader in `black-hole-shader.ts`), up to 1 million pixels
- **EventHorizon** — the contact card's scene: a black hole in three dimensions, turning on its own: light bends round it, through a disc with real thickness and a belt of solid shards (shader in `event-horizon-shader.ts`, drawn by `createGlowShader`), up to 520,000 pixels. It stands between the headline and the links, or among the links once they stack
- **SectionDusk** — CSS only, sets a section apart: a hairline along the top and a faint violet haze (contact); `closed` mirrors both along the bottom (testimonials)
- **TextReveal** — word-by-word blur-in for the hero lines (skipped once the hero intro has played this session, and under reduced motion)

**Utility**
- **MotionProvider** — wraps the app with Motion `LazyMotion` + `domAnimation` (import `m` from `motion/react`, not the full `motion` export)
- **SpeedInsightsWrapper** / **AnalyticsWrapper** — client wrappers for Vercel Speed Insights and Web Analytics that drop `/studio` routes from reporting (`dropStudioEvents` in [studio.ts](src/lib/studio.ts))
- **PasswordGate** — client overlay for protected case studies (`sessionStorage` re-locks on tab close). Soft security only: the page HTML still renders server-side; this is intentional, not access control
- **PortableTextComponents** — Portable Text renderer components for Sanity rich-text fields
- **PortableTextLink** — animated external link used inside Portable Text; renders an external-link icon and an SR-only ", opens in new tab" announcement
- **TableOfContents** — in-page navigation for long case studies; a click smooth-scrolls, writes the `#hash` (`replaceState`) and moves focus to the heading (`tabIndex={-1}`). The current item is the last heading within 96px of the top (lowest one in the top half at the page bottom); a clicked item stays current until the visitor scrolls, taps or presses a key
- **ScrollToSection** — handles `?scrollTo=<section>` deep links on the home page with a smooth scroll (respects `prefers-reduced-motion`)
- **CloseButton** — reusable modal/overlay close button
- **SilentErrorBoundary** — renders nothing when a decorative subtree throws (cursor, nav, analytics, live preview, contact). Page errors go to `src/app/error.tsx`, whose "Try again" calls Next's `retry()` to re-fetch the failed segment
- **MessagePage** — the 404's and the error page's shell: the navbar, then a `heading-error` title centred over the page's links; `background` draws a layer behind it (the 404's WebGL) and gives the page its own stacking layer

## Design

[**design.md**](design.md) is the full design-system reference — color, typography utilities, breakpoints, glass surfaces, motion configs, interaction patterns, component states, sizes and anatomy, how the Pencil design file maps onto the tokens, accessibility conventions, voice and copy rules, a single don'ts list, and a pre-ship checklist.

Styling uses Tailwind v4 with a custom `@theme` block in `globals.css`. Typography uses semantic classes from `globals.css` (`.heading-*`, `.text-*`, `.btn-label`, …) — see [design.md](design.md). Every pill button takes its size (44px tall, 16px each side) from one utility, `btn-pill`; [btn-pill.test.ts](src/components/buttons/__tests__/btn-pill.test.ts) fails a button that sets its own `h-11` and `px-*`. Colour and radius come in two layers: primitives in a plain `:root` block (`amethyst-*`, `ink-*`, alpha steps like `white-10`, `radius-8`; no utility classes) and semantic tokens in `@theme inline` that point at them (`bg-card`, `text-primary-foreground`, `rounded-card`). Components use only the semantic ones; [design-tokens.test.ts](src/constants/__tests__/design-tokens.test.ts) enforces it. Key tokens at a glance:

- **Brand palette** — `amethyst-*` (50–950) primitives; `primary` / `primary-foreground` and per-component roles on top
- **Background** — `background` → `ink-950` `#0D1012`
- **Text** — `foreground` → `ink-50` `#F3F5F6`, `muted-foreground` → `ink-400`
- **Shadows** — `shadow-glass-card` (glass cards), `shadow-glass-edge` (navbar glass, cursor), `shadow-elevated` (prototype embed, demo device frames), `shadow-thumb` (demo Web / Mobile switch), `--shadow-cta-glow` / `--shadow-cta-pressed` (Book a call CTA), `--shadow-icon-pressed` / `--shadow-close-pressed` (icon and close button press states; all four read by Motion)
- **Radius** — roles over the `radius-4/6/7/8/10/12` primitives: `rounded-control` 8px (buttons, switch track, skip link), `rounded-chip` 8px (tags, chips), `rounded-skeleton` 8px, `rounded-dialog` 8px, `rounded-field` 10px, `rounded-control-inset` 7px, `rounded-card` 12px (cards, panels), `rounded-image` 12px (covers, figures), `rounded-thumb` 6px (demo switch thumb), `rounded-focus` 4px (focus ring on unrounded elements), `rounded-device` / `rounded-device-screen` (demo phone frame, iPhone 18 Pro Max corners scaled to the rendered phone), `rounded-full` for circles/capsules, `rounded-none` only for a live demo in full screen; no other steps
- **Containers** — `max-w-column` 600px (section content below `tab`), `max-w-page` 1440px (at `xl`), `max-w-lede` 60ch (case-study description), `w-floating` (the viewport less a 16px gutter each side: compact navbar, password card)
- **Type scale** — `text-11` … `text-48` (px), `leading-115` … `leading-170` (%), `tracking-1` … `tracking-10` (em/100, `-tracking-N` for negative); only the type classes read it
- **Blur** — roles over the `blur-4/8/12/16/20/32` primitives: `backdrop-blur-glass` 32px, `-glass-grid` 16px, `-bar` 20px, `-frosted` 12px, `-dialog` 8px, `-backdrop` 4px, and `--blur-ladder` (the project card's hover ladder)
- **Layers** — `z-float` 50 (navbar, Back to top, the hero's preview cards), `z-gate` 200, `z-dialog` 9999, `z-cursor` 10000; inside a component, steps `z-1` … `z-10`
- **CSS motion** — `ease-out-strong` (= `EASE_OUT`), `duration-sweep` / `-sweep-label` / `-logo`, for the few CSS transitions; everything else is Motion
- **Breakpoints** — `mobile: 600px`, `tab: 730px`, `md: 810px`, `desk: 1088px`, `lg: 1200px`, `xl: 1440px`, the complete set: Tailwind's default `sm` and `2xl` are switched off (all mirrored in JS via `BREAKPOINTS` in [tokens.ts](src/constants/tokens.ts))
- **Page gutter** — 16px (`px-4`) on every page and section below `tab`

## Constants

- **animations.ts** — every Motion value, named by job: springs (`SPRING_SNAP`, `SPRING_CURSOR`, `SPRING_RISE`, …), tweens (`FIELD_MORPH`, `GLOW_FADE`, `POPOVER_IN`, …), delays, distances on a 4px scale (`SHIFT_8/12/16/20`), sizes (`PRESS_SCALE`, …), opacities and motion blurs. Components import these, never a number
- **tokens.ts** — JS mirrors of the `globals.css` tokens, for contexts where CSS variables can't be used: the `AMETHYST` and `INK` primitive ramps and the logo's `VIOLET` (never imported by components), then the semantic `BACKGROUND` (Next.js metadata and manifest) and `SCENE` (WebGL shader stops); `RADII` (`CHIP`, `FIELD`, and `FULL` standing in for the `full` keyword) for SVG / Motion geometry; every `--breakpoint-*` token (`BREAKPOINTS`) for layout decisions made in JS; and the JS-only `*_QUERY` media queries: `FINE_POINTER_QUERY` (mouse or trackpad present: the custom cursor, the `mouse:` variant, live-demo full screen) and `REDUCED_MOTION_QUERY` (`usePrefersReducedMotion`)
- **layout.ts** — `ARTICLE_IMAGE_SIZES`, the `sizes` string for case-study cover and body images, mirroring the article column's width at each breakpoint
- **site.ts** — `SITE_URL`, `SITE_NAME`, `SITE_BRAND` (Google site name `ily2a` / `applicationName`), `EMAIL`, `LINKEDIN_HANDLE` / `LINKEDIN_URL`, `X_HANDLE` / `X_URL`, `GITHUB_HANDLE` / `GITHUB_URL`, `LIBRARY_NAME` / `LIBRARY_URL` (the component library), `GITHUB_AVATAR_URL` (the hero GitHub card's avatar), `CAL_BOOKING_URL`, `OG_IMAGE` (default share image and its size), `SEARCH_THUMBNAIL` (the hero door in a square, for Google's result thumbnail), `SITE_DESCRIPTION`, `CRAFT_DESCRIPTION`. Components read these instead of typing the name, email, handles or URLs

## Data

- **testimonials.ts** — static testimonials array (avoids a Sanity round-trip for this rarely-changing content)

## Hooks

- **useWindowWidth** — reactive window width for responsive logic in JS
- **useButtonState** — default / hover / pressed state behind Button's `ghost` / `close` variants and the navbar Logo; a tap on touch never leaves them stuck in hover
- **useMediaQuery** — live `matchMedia(query).matches` via `useSyncExternalStore`; returns `serverValue` (default false) on the server and while hydrating. `useIsTouch`, `usePrefersReducedMotion`, `SmoothCursor` and `LiveDemo` are built on it
- **useIsTouch** — true when there's no mouse or trackpad (the `mouse:` variant's test in JS); picks touch press feedback by input, not width
- **usePrefersReducedMotion** — `useMediaQuery(REDUCED_MOTION_QUERY)`
- **useHeroIntroPlayed** — session flag to skip the hero entrance after the visitor has seen it; only `HeroSection` sets it (`markHeroIntroPlayed`), so landing on a case study first still gets the intro
- **useActiveSection** — tracks which home-page section is in the viewport for nav highlighting
- **useWebGLBackground** — shared lifecycle for the WebGL backgrounds: pauses the RAF loop when the canvas is off-screen, the tab is hidden, or a modal covers it; honours `prefers-reduced-motion` (one static frame), and holds the same frame when the background reports the machine too slow (`isTooSlow`); caps the frame rate (`maxFps`); rebuilds cleanly on GL context loss/restore; and leaves the background empty if `setup` throws (no WebGL), so the section around it stays. Each background supplies a `setup(container)` that returns its renderer hooks (typed as `WebGLBackgroundContext`)
- **useInertOthers** — while a modal layer is open, makes everything outside it inert (`lib/inert-others.ts`: Tab, the pointer and screen readers only reach the layer); returns `release` for a close that hands focus back in the same handler. The booking dialog and the password gate
- **useSpotlight** — RAF-throttled pointer tracker that writes `--mx` / `--my` CSS variables on the target element, used by Button's `spotlight` prop and by GlassCard's (the capability cards)

## Lib

- **route-security.ts** — security helpers shared by the API route handlers (sliding-window rate limiter, IP extraction, constant-time string compare)
- **color.ts** — `hexToRgbNormalized`, converts a design-token hex string into a `0..1` `[r, g, b]` array for WebGL `vec3` uniforms; shared by the WebGL backgrounds where CSS variables can't reach
- **json-ld.ts** — safe JSON-LD serialiser for `<script>` injection
- **modal-store.ts** — framework-agnostic singleton (no React) tracking whether any blocking modal is open via `pushModalOpen` / `popModalOpen`; WebGL backgrounds subscribe imperatively (`subscribeToModalOpen` / `getModalOpen`) to pause their RAF loops while occluded
- **portable-text.ts** — pure helpers (`toId`, `dedupeIds`, `blockText`) for Portable Text content, server-safe
- **scroll.ts** — Motion-based smooth-scroll helper (`animate` from `motion/react`). Holds a module-level controller and stops any in-flight animation before starting a new one, so concurrent calls (rapid nav clicks, ToC + BackToTop overlap) don't fight for `window.scrollY`. Respects `prefers-reduced-motion`, and `scrollToElement` stops short by the target's `scroll-margin-top` (as a native `#hash` jump does)
- **cal-embed-message.ts** — parses Cal.com embed `postMessage` payloads (`CAL::__closeIframe`, `CAL::__dimensionChanged`, plus legacy `type` names) for BookingButton
- **studio.ts** — the embedded Studio's route: `STUDIO_PATH` (also `sanity.config.ts`'s `basePath`), `isStudioPath` (keeps the custom cursor out of it) and `dropStudioEvents` (the Analytics / Speed Insights `beforeSend` that drops Studio visits)
- **async-shader.ts** — `createAsyncShader(fragment, uniforms)`: raw WebGL2 for the scenes (the hero's takes over a second to compile on a first visit); `status()` says when it is ready (`KHR_parallel_shader_compile`) and `finished()` when the last frame is done (a fence), so nothing blocks the main thread; `noCard` says when the processor does the drawing. The caller adds the canvas to the page. `compileProgram` is the part `glow-shader.ts` shares
- **glow-shader.ts** — `createGlowShader(fragment, uniforms)`: the same contract, for a scene that writes light (the contact card's). It blends each frame into the ones before it, so grain and jagged edges average out, then adds the glow
- **set-ref.ts** — `setRef(ref, el)` hands a node to a ref of either kind (callback or object); Button uses it to pass its node to a caller's ref and its spotlight at once

## Deployment

The site is designed to deploy on [Vercel](https://vercel.com). Set every variable from the [environment variables](#2-set-up-environment-variables) section in the Vercel project settings before deploying.

Sanity images don't go through the Next.js image optimizer: `SanityImage` loads them from Sanity's image CDN, so `next.config.ts` has no `remotePatterns`. `/favicons/*` and `/assets/*` (logo SVGs) are served with a one-month `Cache-Control`; their filenames carry no hash, so rename a file to bust the cache. The following permanent (308) redirects are in place:

- `/work` → `/craft`
- `/work/:slug` → `/craft/:slug`

### Security headers and CSP

[next.config.ts](next.config.ts) ships:

- A strict [Content Security Policy](https://developer.mozilla.org/en-US/docs/Web/HTTP/CSP) for the public site (`/((?!studio).*)`), allowlisting Sanity, Figma embeds, Vercel telemetry / Live, and Cal.com as a frame only (`frame-src`): what the booking iframe loads is governed by Cal.com's own CSP. Fonts are self-hosted; `font-src` is `'self' https://vercel.live`. The CSP tightens to your specific Sanity project's origins when `NEXT_PUBLIC_SANITY_PROJECT_ID` is set. Dev builds also allow `'unsafe-eval'` on `script-src` for React callstacks.
- A separate, more permissive CSP scoped to `/studio(.*)` because Sanity Studio's plugin system needs `unsafe-eval` and broader connect-src. It also allows the Studio's UI font host (`design-system-static.sanity.io`, seen under Sanity 6). The Studio uses `next-sanity/studio/client-component`, which skips the `core.sanity-cdn.com` dashboard bridge script, so that host isn't allowed. Studio does **not** inherit the public-site HSTS / framing / permissions headers — only its CSP.
- On public routes: HSTS preload (1 year, `includeSubDomains`), `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin`, and a `Permissions-Policy` denying camera/microphone/geolocation.

### Sanity → ISR webhook

`/api/revalidate` is the on-demand revalidation endpoint. To wire it up:

1. In Sanity manage console, add a webhook on the production dataset that fires on `create`/`update`/`delete` for `caseStudy` documents.
2. Set the webhook URL to `https://<your-domain>/api/revalidate`.
3. Set the webhook's **Secret** to the same value as `SANITY_WEBHOOK_SECRET` in your Vercel environment variables. Add no custom headers: Sanity signs each delivery (`sanity-webhook-signature`, HMAC-SHA256 over the timestamp and body), so the secret itself never crosses the network.

The route checks the signature in constant time, rejects signatures older than 5 minutes (replays), caps the body at 1 MB, and keeps a pre-auth IP limit (120/hr) plus a post-auth fixed-key sliding-window limit (60/hr) so a leaked secret can't drain the cache or exhaust Sanity API quota.

To revalidate a local dev server (`.env.local` needs its own `SANITY_WEBHOOK_SECRET`), send a signed request:

```sh
node --env-file=.env.local -e "const b='{}',t=Date.now(),v=require('crypto').createHmac('sha256',process.env.SANITY_WEBHOOK_SECRET).update(t+'.'+b).digest('base64url');fetch('http://localhost:3000/api/revalidate',{method:'POST',headers:{'sanity-webhook-signature':'t='+t+',v1='+v},body:b}).then(r=>r.json()).then(console.log)"
```

## Tests

Vitest is configured with the `node` environment by default ([vitest.config.mts](vitest.config.mts)). Tests live next to the code they cover under `__tests__/` folders:

- `src/app/api/__tests__/revalidate.test.ts`
- `src/app/api/__tests__/unlock.test.ts`
- `src/lib/__tests__/route-security.test.ts`
- `src/lib/__tests__/color.test.ts`
- `src/lib/__tests__/json-ld.test.ts`
- `src/lib/__tests__/modal-store.test.ts`
- `src/lib/__tests__/portable-text.test.ts`
- `src/lib/__tests__/scroll.test.ts`
- `src/lib/__tests__/cal-embed-message.test.ts`
- `src/sanity/lib/__tests__/image.test.ts`
- `src/constants/__tests__/tokens.test.ts`
- `src/constants/__tests__/design-tokens.test.ts` (the token system: components use semantic tokens only, the type scale only inside type classes, Motion values only from `animations.ts`, no raw px in a `[value]`; both read `globals.css` through `globals-css.ts`)
- `src/data/__tests__/testimonials.test.ts`
- `src/hooks/__tests__/useMediaQuery.test.ts`
- `src/hooks/__tests__/useWebGLBackground.test.tsx` (a section survives a WebGL setup that throws; a machine too slow to animate gets one still frame)
- `src/components/buttons/__tests__/BackToTop.test.tsx`
- `src/components/buttons/__tests__/btn-pill.test.ts` (every pill button sizes through `btn-pill`)
- `src/components/buttons/__tests__/CopyEmailButton.test.tsx`
- `src/components/booking/__tests__/BookingButton.test.tsx`
- `src/demos/bare-planner/__tests__/data.test.ts`

Components/hooks that need a DOM should add `// @vitest-environment jsdom` at the top of the test file — the default `node` environment stays fast for helper-level unit tests. Vitest 5 uses Vite’s Oxc JSX transform (`oxc.jsx.runtime: 'automatic'` in [vitest.config.mts](vitest.config.mts)).

## SEO

- **Sitemap** — App Router [src/app/sitemap.ts](src/app/sitemap.ts); pulls case study slugs from Sanity via `fetchSanityListStatic`; prerendered, and refreshed when the publish webhook revalidates the `sanity` tag
- **robots.txt** — static, lives at [public/robots.txt](public/robots.txt) (sitemap URL hardcoded to production `ily2a.net`)
- **JSON-LD** — root `WebSite` + `Person` from [src/app/layout.tsx](src/app/layout.tsx) (`SITE_BRAND` / `SITE_NAME`, `sameAs` LinkedIn, GitHub and X); the home page adds a `WebPage` node ([src/app/page.tsx](src/app/page.tsx)); case studies also emit `CreativeWork` on [craft/[slug]](src/app/craft/[slug]/page.tsx)
- **Google site name** — `WebSite.name` is `SITE_BRAND` (`ily2a`) and `alternateName` is `SITE_NAME` only. Keep the domain out of `alternateName`: Google falls back to it anyway, and listing it lets Google show `ily2a.net` instead of the brand
- **Search thumbnail** — the home page's `primaryImageOfPage` is [public/search-door.jpg](public/search-door.jpg) (`SEARCH_THUMBNAIL`, 916×916, the hero door without the text), so Google's square result thumbnail stops being whichever project card it picks. It's a hint, not a guarantee
- **OG image** — site default [public/og-door.jpg](public/og-door.jpg) (`OG_IMAGE` in site.ts, 1200×630); case studies prefer the Sanity cover (1200×630) with that file as fallback
- **Web app manifest** — generated by [src/app/manifest.ts](src/app/manifest.ts) from `SITE_BRAND`, `SITE_DESCRIPTION` and the `BACKGROUND` token, served at `/manifest.webmanifest`
