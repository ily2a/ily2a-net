'use client'

import { m } from 'motion/react'
import type { ComponentPropsWithRef, ElementType } from 'react'

// The site's one button. `size` and `variant` are its props, like a Figma
// main component's Size and Type. What a press does stays in the component
// that uses it (BookingButton opens the dialog, CopyEmailButton copies, …),
// and so do its Motion props (entrance, press, hover), which pass straight
// through. Text styling (btn-label, link-label, text-caption) is the caller's.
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
// A press effect that isn't a fill (ContactButton's conic edge,
// MobileContactButton's ripple, the spotlight glow) is drawn as children by
// the component that owns it.

const SIZES = {
  pill: 'btn-pill',
  icon: 'size-11',
  nav:  'w-26 h-11',
  full: 'w-full h-11',
} as const

const VARIANTS = {
  /** Book a call */
  cta:           'bg-linear-to-b from-cta-1 to-cta-2 text-on-brand',
  /** Spotlight CTA (Home) */
  brand:         'bg-brand text-on-brand',
  /** Spotlight CTA (View all projects) */
  dark:          'bg-spotlight-button-dark text-on-spotlight-button-dark',
  /** Frosted: Echoes about me, Email me */
  glass:         'border border-glass-border bg-surface-blur text-text-primary backdrop-blur-md',
  /** Glass with no blur: View full screen */
  'glass-flat':  'border border-glass-border bg-glass-bg text-text-primary',
  /** Contact in the compact navbar */
  surface:       'border border-glass-border bg-surface',
  'back-to-top': 'bg-back-to-top text-on-back-to-top',
  /** Unlock case study (.sweep-button in globals.css) */
  sweep:         'sweep-button',
  /** Craft, Skills, the socials: colours animate from ICON_LINK_BUTTON_STATES */
  ghost:         'border border-clear',
  /** Colours animate from CloseButton's states */
  close:         'border-2',
} as const

export type ButtonSize = keyof typeof SIZES
export type ButtonVariant = keyof typeof VARIANTS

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

type ButtonProps<C extends ElementType> = ButtonStyleProps & { as?: C } &
  Omit<ComponentPropsWithRef<C>, keyof ButtonStyleProps | 'as'>

export default function Button<C extends ElementType = typeof m.button>({
  as, size, variant, block, className, ...rest
}: ButtonProps<C>) {
  const Component: ElementType = as ?? m.button
  return <Component {...rest} className={buttonClasses({ size, variant, block, className })} />
}
