'use client'

import { m } from 'motion/react'
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react'
import Linkedin02Icon from '@hugeicons-pro/core-duotone-rounded/Linkedin02Icon'
import GithubIcon from '@hugeicons-pro/core-duotone-rounded/GithubIcon'
import NewTwitterIcon from '@hugeicons-pro/core-duotone-rounded/NewTwitterIcon'
import { GITHUB_URL, LINKEDIN_URL, X_URL } from '@/constants/site'
import Button from '@/components/buttons/Button'

// Duotone Rounded, 24px, stroke 1.5: linkedin-02, github, new-twitter.
// Each glyph is nudged until it looks centred in its button: the cat's body
// sits 2px right and 1px high of the centre, and LinkedIn's weight (the "in")
// sits 2px low under its small dot.
const NETWORKS = {
  linkedin: { href: LINKEDIN_URL, label: 'LinkedIn profile', size: 24, icon: Linkedin02Icon, className: '-translate-y-0.5' },
  github:   { href: GITHUB_URL,   label: 'GitHub profile',   size: 24, icon: GithubIcon, className: '-translate-x-0.5 translate-y-px' },
  x:        { href: X_URL,        label: 'X profile',        size: 24, icon: NewTwitterIcon, className: '' },
} satisfies Record<'linkedin' | 'github' | 'x', { href: string; label: string; size: number; icon: IconSvgElement; className: string }>

export default function SocialLinkButton({ network }: { network: keyof typeof NETWORKS }) {
  const { href, label, size, icon, className: iconClass } = NETWORKS[network]

  return (
    <Button
      as={m.a}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      size="icon"
      variant="ghost"
      // 1px down: the handle beside it is mostly lowercase with a descender,
      // so it reads 1px below the row's middle; the button meets it there.
      className="shrink-0 relative top-px"
    >
      {({ color }) => (
        <HugeiconsIcon icon={icon} size={size} color={color} className={iconClass} aria-hidden />
      )}
    </Button>
  )
}
