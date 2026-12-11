'use client'

import type { AriaAttributes } from 'react'
import { m } from 'motion/react'
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react'
import WebDesign01Icon from '@hugeicons-pro/core-duotone-rounded/WebDesign01Icon'
import WebDesign02Icon from '@hugeicons-pro/core-duotone-rounded/WebDesign02Icon'
import Button from '@/components/buttons/Button'

// Duotone Rounded. Craft is web-design-01; Skills is web-design-02. `color` is the
// ghost state's icon colour, the same one the label animates to.
const ICONS = { craft: WebDesign01Icon, skills: WebDesign02Icon } satisfies Record<string, IconSvgElement>

interface NavbarButtonProps {
  icon: keyof typeof ICONS
  label: string
  /** Compact navbar (from FloatingNav): icon only. */
  isMobile: boolean
  onClick: () => void
  'aria-current'?: AriaAttributes['aria-current']
}

export default function NavbarButton({ icon, label, isMobile, onClick, 'aria-current': ariaCurrent }: NavbarButtonProps) {
  const glyph = ICONS[icon]

  return (
    <Button
      onClick={onClick}
      // Mobile renders icon-only, so aria-label is required; desktop renders
      // the visible label span and would otherwise double-name the control.
      aria-label={isMobile ? label : undefined}
      aria-current={ariaCurrent}
      size={isMobile ? 'icon' : 'nav'}
      variant="ghost"
      className={isMobile ? 'shrink-0' : 'shrink-0 gap-2'}
    >
      {/* One set of colours for both layouts: on touch the button never
          enters `hover`. */}
      {({ color, transition }) => (
        <>
          <HugeiconsIcon icon={glyph} size={24} color={color} aria-hidden />
          {!isMobile && (
            <m.span className="link-label" animate={{ color }} transition={transition}>
              {label}
            </m.span>
          )}
        </>
      )}
    </Button>
  )
}
