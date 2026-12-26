'use client'

import { m, type Transition } from 'motion/react'
import { useCallback, type ComponentPropsWithRef, type ElementType, type ReactNode, type Ref } from 'react'
import { SPRING_SNAP, INSTANT, HOVER_LIFT, PRESS_SCALE } from '@/constants/animations'
import { useButtonState, type ButtonState } from '@/hooks/useButtonState'
import { useIsTouch } from '@/hooks/useIsTouch'
import { useSpacePress } from '@/hooks/useSpacePress'
import { useSpotlight } from '@/hooks/useSpotlight'
import SpotlightLayer from '@/components/effects/SpotlightLayer'
import { setRef } from '@/lib/set-ref'

// The site's one button. `size` and `variant` are its props, like a Figma
// main component's Size and Type, and so are what a press looks like
// (`press`) and the cursor glow (`spotlight`). What a press does stays in the
// component that uses it (BookingButton opens the dialog, CopyEmailButton
// copies, …), and so do its other Motion props (entrance, exit), which pass
// straight through. Text styling (btn-label, link-label, text-caption) is the
// caller's.
//
// Every button is 44px tall:
//   pill  44 tall, 16px each side (btn-pill), width follows the label (default)
//   icon  44 × 44
//   nav   104 × 44, the desktop navbar
//   full  full width × 44
//
// It renders `m.button`. Pass `as` for a link: `m.a` for an outside address
// (Book a call, the socials), `m.create(Link)` for a page of the site
// (SpotlightButton).
//
// Two variants have their own default / hover / pressed colours (STATES
// below): `ghost` (Craft, Skills, the socials) and `close`. Button runs the
// states and animates the fill, edge and shadow; the icon's colour comes back
// through children as a function: `{({ color }) => <HugeiconsIcon color={color} … />}`.
//
// A press effect that isn't a fill or a scale (ContactButton's conic edge and
// compact ripple, CopyEmailButton's ring) is drawn as children
// by the component that owns it.

const SIZES = {
  pill: 'btn-pill',
  icon: 'size-11',
  nav:  'w-26 h-11',
  full: 'w-full h-11',
} as const

// Windows High Contrast drops every fill, so a look with no border of its own
// gets one there (forced-colors:border). Without it, the button reads as text.
// A gradient leaves the system no colour to repaint, so cta and sweep bring
// their own plate: Book a call stands on the hero's scene.
const VARIANTS = {
  /** Book a call */
  cta:           'bg-linear-to-b from-cta-1 to-cta-2 text-primary-foreground forced-colors:border forced-colors:bg-[Canvas]',
  /** Spotlight CTA (Home) */
  brand:         'bg-primary text-primary-foreground forced-colors:border',
  /** Spotlight CTA (View all projects) */
  dark:          'bg-spotlight-button-dark text-on-spotlight-button-dark forced-colors:border',
  /** Frosted: Echoes about me, Email me, View full screen */
  glass:         'border border-glass-border bg-surface-blur text-foreground backdrop-blur-frosted',
  /** Contact in the compact navbar */
  surface:       'border border-glass-border bg-card',
  'back-to-top': 'bg-back-to-top text-on-back-to-top forced-colors:border',
  /** Unlock case study (.sweep-button in globals.css) */
  sweep:         'sweep-button forced-colors:border forced-colors:bg-[Canvas]',
  /** Craft, Skills, the socials: colours animate from STATES.ghost */
  ghost:         'border border-clear',
  /** Colours animate from STATES.close */
  close:         'border-2',
} as const

export type ButtonSize = keyof typeof SIZES
export type ButtonVariant = keyof typeof VARIANTS

interface StateStyle {
  /** The icon (and label) colour, handed to children. */
  color: string
  /** The rest is animated on the button itself. */
  [property: string]: string
}

// Each state's colours. The key order is the order Motion animates them in.
const STATES: Partial<Record<ButtonVariant, Record<ButtonState, StateStyle>>> = {
  ghost: {
    default: {
      borderColor:     'var(--color-clear)',
      backgroundColor: 'var(--color-clear)',
      color:           'var(--color-on-icon-button)',
      boxShadow:       'none',
    },
    hover: {
      borderColor:     'var(--color-icon-button-border-hover)',
      backgroundColor: 'var(--color-clear)',
      color:           'var(--color-on-icon-button-hover)',
      boxShadow:       'none',
    },
    pressed: {
      borderColor:     'var(--color-icon-button-border-pressed)',
      backgroundColor: 'var(--color-card)',
      color:           'var(--color-on-icon-button-pressed)',
      boxShadow:       'var(--shadow-icon-pressed)',
    },
  },
  close: {
    default: {
      backgroundColor: 'var(--color-close-button)',
      borderColor:     'var(--color-close-button-border)',
      boxShadow:       'none',
      color:           'var(--color-on-close-button)',
    },
    hover: {
      backgroundColor: 'var(--color-close-button-hover)',
      borderColor:     'var(--color-close-button-border-hover)',
      boxShadow:       'none',
      color:           'var(--color-on-close-button-hover)',
    },
    pressed: {
      backgroundColor: 'var(--color-close-button-pressed)',
      borderColor:     'var(--color-close-button-border-pressed)',
      boxShadow:       'var(--shadow-close-pressed)',
      color:           'var(--color-on-close-button-pressed)',
    },
  },
}

// What a press looks like:
//   scale  shrinks to 0.97 on the snap spring (Unlock, Back to top, Contact,
//          the spotlight CTAs, View full screen)
//   lift   rises 1px on hover (and a glass edge brightens), instant in and
//          out; a press drops it back with a mouse, or scales on touch, which
//          has no lift. Pass `whileTap` for another pressed look (Book a call
//          drops its glow); it gets the same snap.
export type ButtonPress = 'scale' | 'lift'

const SCALE_TAP = { scale: PRESS_SCALE }
// `out: true`: leaving the hover or press uses these too, not the caller's
// `transition` (often a delayed entrance).
const HOVER_OUT: Transition = { ...INSTANT, out: true }
const TAP_OUT: Transition = { ...SPRING_SNAP, out: true }
// The edge a lifted button's hover brightens, by variant.
const HOVER_EDGE: Partial<Record<ButtonVariant, string>> = { glass: 'var(--color-border-hover)' }
// The fill a hover swaps in, by variant: one step along the ramp, under the
// cursor glow. Motion puts the button's own fill back on leave.
const HOVER_FILL: Partial<Record<ButtonVariant, string>> = {
  brand:         'var(--color-primary-hover)',
  dark:          'var(--color-spotlight-button-dark-hover)',
  'back-to-top': 'var(--color-back-to-top-hover)',
}

// SpotlightLayer takes no props, so its element is constant: built once.
const SPOTLIGHT = <SpotlightLayer />

interface ButtonStyleProps {
  size?: ButtonSize
  /** Leave out for a button that draws its own fill (ContactButton's layers). */
  variant?: ButtonVariant
  /** Block-level (`flex`) instead of inline (`inline-flex`): Close, which
   *  sits in a plain block wrapper, and the full-width Unlock. */
  block?: boolean
  className?: string
}

export function buttonClasses({ size = 'pill', variant, block = false, className }: ButtonStyleProps): string {
  return [
    block ? 'flex' : 'inline-flex',
    'items-center justify-center rounded-control',
    SIZES[size],
    variant && VARIANTS[variant],
    className,
  ].filter(Boolean).join(' ')
}

/** What a `ghost` or `close` button hands a function child. */
export interface ButtonRenderState {
  state: ButtonState
  /** This state's icon colour. */
  color: string
  /** The transition the button's colours use: instant, or the snap on press. */
  transition: Transition
}

interface ButtonOwnProps extends ButtonStyleProps {
  press?: ButtonPress
  /** A radial glow that follows the cursor (SpotlightLayer). The button needs
   *  a position (relative, fixed) and `overflow-hidden` to hold it, and its
   *  content `relative z-10` to stay above it. */
  spotlight?: boolean
  children?: ReactNode | ((s: ButtonRenderState) => ReactNode)
}

type ButtonProps<C extends ElementType> = ButtonOwnProps & { as?: C } &
  Omit<ComponentPropsWithRef<C>, keyof ButtonOwnProps | 'as'>

export default function Button<C extends ElementType = typeof m.button>({
  as, size, variant, block, className, press, spotlight = false, children, ...rest
}: ButtonProps<C>) {
  const Component: ElementType = as ?? m.button
  const own = rest as { ref?: Ref<HTMLElement>; whileTap?: Record<string, unknown> }

  // Hooks run for every button; each is a few refs, and only the ones its
  // props ask for get wired up.
  const { state, handlers } = useButtonState()
  const isTouch = useIsTouch()
  const { ref: glowRef, onMouseMove: glowMove } = useSpotlight()
  // Space presses like Enter, so a key press looks like a click.
  const keys = useSpacePress()
  const callerRef = own.ref
  const bothRefs = useCallback((el: HTMLElement | null) => {
    glowRef(el)
    setRef(callerRef, el)
  }, [glowRef, callerRef])

  // Defaults first: the caller's own props win.
  const defaults: Record<string, unknown> = { ...keys }
  let content = children

  const states = variant && STATES[variant]
  if (states) {
    const { color, ...animate } = states[state]
    const transition = state === 'pressed' ? SPRING_SNAP : INSTANT
    Object.assign(defaults, handlers, { animate, transition })
    if (typeof children === 'function') content = children({ state, color, transition })
  }

  const fill = variant && HOVER_FILL[variant]
  if (fill) defaults.whileHover = { backgroundColor: fill, transition: HOVER_OUT }

  if (press === 'scale') {
    defaults.whileTap = SCALE_TAP
    defaults.transition ??= SPRING_SNAP
  } else if (press === 'lift') {
    const edge = variant && HOVER_EDGE[variant]
    defaults.whileHover = { ...HOVER_LIFT, ...(edge && { borderColor: edge }), ...(fill && { backgroundColor: fill }), transition: HOVER_OUT }
  }

  const props: Record<string, unknown> = { ...defaults, ...rest }

  if (press === 'lift') {
    // The caller's whileTap is the pressed look; the snap goes on top.
    const tap = own.whileTap ?? (isTouch ? SCALE_TAP : { y: 0 })
    props.whileTap = 'transition' in tap ? tap : { ...tap, transition: TAP_OUT }
  }

  if (spotlight) {
    props.ref = callerRef ? bothRefs : glowRef
    props.onMouseMove = glowMove
  }

  return (
    <Component {...props} className={buttonClasses({ size, variant, block, className })}>
      {spotlight && SPOTLIGHT}
      {content as ReactNode}
    </Component>
  )
}
