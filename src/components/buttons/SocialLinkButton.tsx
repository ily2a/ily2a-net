'use client'

import { m } from 'motion/react'
import { GITHUB_URL, LINKEDIN_URL, X_URL } from '@/constants/site'
import { useButtonState, type ButtonState } from '@/hooks/useButtonState'
import { SPRING_SNAP, INSTANT } from '@/constants/animations'
import Button from '@/components/buttons/Button'

interface IconLinkButtonStyle {
  borderColor: string
  backgroundColor: string
  iconColor: string
  boxShadow: string
}

// Shared with NavbarButton so the icon buttons stay one family.
export const ICON_LINK_BUTTON_STATES: Record<ButtonState, IconLinkButtonStyle> = {
  default: {
    borderColor:     'var(--color-clear)',
    backgroundColor: 'var(--color-clear)',
    iconColor:       'var(--color-on-icon-button)',
    boxShadow:       'none',
  },
  hover: {
    borderColor:     'var(--color-icon-button-border-hover)',
    backgroundColor: 'var(--color-clear)',
    iconColor:       'var(--color-on-icon-button-hover)',
    boxShadow:       'none',
  },
  pressed: {
    borderColor:     'var(--color-icon-button-border-pressed)',
    backgroundColor: 'var(--color-surface)',
    iconColor:       'var(--color-on-icon-button-pressed)',
    boxShadow:       'var(--shadow-icon-pressed)',
  },
}

// 24×24 glyphs; each is drawn at a size that balances its visual weight
// (LinkedIn is a solid square, the X mark is open line work, and the GitHub
// circle needs the full 24 to weigh as much as the 22px square).
const NETWORKS = {
  linkedin: {
    href:  LINKEDIN_URL,
    label: 'LinkedIn profile',
    size:  22,
    path:  'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z',
  },
  github: {
    href:  GITHUB_URL,
    label: 'GitHub profile',
    size:  24,
    path:  'M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12',
  },
  x: {
    href:  X_URL,
    label: 'X profile',
    size:  20,
    path:  'M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z',
  },
} as const

export default function SocialLinkButton({ network }: { network: keyof typeof NETWORKS }) {
  const { state, handlers } = useButtonState()
  const { href, label, size, path } = NETWORKS[network]
  const s = ICON_LINK_BUTTON_STATES[state]

  return (
    <Button
      as={m.a}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      {...handlers}
      animate={{
        borderColor:     s.borderColor,
        backgroundColor: s.backgroundColor,
        boxShadow:       s.boxShadow,
      }}
      // Hover is instant (hover restraint, design.md); only press keeps the snap spring.
      transition={state === 'pressed' ? SPRING_SNAP : INSTANT}
      size="icon"
      variant="ghost"
      className="shrink-0"
    >
      <svg width={size} height={size} viewBox="0 0 24 24" fill={s.iconColor} aria-hidden="true">
        <path d={path} />
      </svg>
    </Button>
  )
}
