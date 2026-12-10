'use client'

// Every button renders Button (Button.tsx: size, variant, `as`). On top of it:
//   • Spotlight CTA (radial cursor glow on a filled pill) → SpotlightButton
//     (this file), optionally wrapped in a named component for a fixed call site
//     (e.g. HomeButton, ViewAllProjectsButton). It is link-only (href required);
//     for an action, give Button `spotlight` as BackToTop does.
//   • Icon / nav toggle with discrete default/hover/pressed states → Button's
//     `ghost` or `close` variant (e.g. NavbarButton, CloseButton, SocialLinkButton).
//   • One-off visual treatment that none of the above expresses (conic gradient,
//     ripple) → bespoke component (e.g. ContactButton, with its `compact` look).
//     The Cal.com booking trigger + modal lives in src/components/booking/.

import { m } from 'motion/react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import Button from '@/components/buttons/Button'

// Module-level: m.create() is stable and shouldn't re-run on render
const MotionLink = m.create(Link)

type SpotlightVariant = 'default' | 'dark'

interface SpotlightButtonProps {
  href: string
  children: ReactNode
  variant?: SpotlightVariant
}

export default function SpotlightButton({ href, children, variant = 'default' }: SpotlightButtonProps) {
  return (
    <Button
      as={MotionLink}
      href={href}
      spotlight
      press="scale"
      variant={variant === 'dark' ? 'dark' : 'brand'}
      className="relative btn-label overflow-hidden select-none no-underline"
    >
      <span className="relative z-10">{children}</span>
    </Button>
  )
}
