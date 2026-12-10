'use client'

// Every button renders Button (Button.tsx: size, variant, `as`). On top of it:
//   • Spotlight CTA (radial cursor glow on a filled pill) → SpotlightButton
//     (this file), optionally wrapped in a named component for a fixed call site
//     (e.g. HomeButton, ViewAllProjectsButton). It is link-only (href required);
//     for an action, give Button useSpotlight + SpotlightLayer as BackToTop does.
//   • Icon / nav toggle with discrete default/hover/pressed states → useButtonState
//     + a `states` style map (e.g. NavbarButton, CloseButton, SocialLinkButton).
//   • One-off visual treatment that none of the above expresses (conic gradient,
//     ripple) → bespoke component (e.g. ContactButton, MobileContactButton).
//     The Cal.com booking trigger + modal lives in src/components/booking/.

import { m } from 'motion/react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { SPRING_SNAP } from '@/constants/animations'
import { useSpotlight } from '@/hooks/useSpotlight'
import SpotlightLayer from '@/components/effects/SpotlightLayer'
import Button from '@/components/buttons/Button'

// Module-level: m.create() is stable and shouldn't re-run on render
const MotionLink = m.create(Link)

// SpotlightLayer takes no props, so its element is constant — build it once at
// module scope instead of rebuilding the JSX on every render.
const SPOTLIGHT = <SpotlightLayer />

type SpotlightVariant = 'default' | 'dark'

interface SpotlightButtonProps {
  href: string
  children: ReactNode
  variant?: SpotlightVariant
}

export default function SpotlightButton({ href, children, variant = 'default' }: SpotlightButtonProps) {
  const { ref, onMouseMove } = useSpotlight()
  return (
    <Button
      as={MotionLink}
      ref={ref}
      href={href}
      onMouseMove={onMouseMove}
      whileTap={{ scale: 0.97 }}
      transition={SPRING_SNAP}
      variant={variant === 'dark' ? 'dark' : 'brand'}
      className="relative btn-label overflow-hidden select-none no-underline"
    >
      {SPOTLIGHT}
      <span className="relative z-10">{children}</span>
    </Button>
  )
}
