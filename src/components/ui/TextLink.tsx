import type { ComponentPropsWithRef, ElementType } from 'react'
import { LINK_HOVER_OPACITY, SPRING_SNAP } from '@/constants/animations'

// The site's text link, in three kinds:
//
//   action   a way out on the 404, error and booking-fallback screens:
//            btn-label, brand, underlined, no hover. Renders as `a` (pass
//            `as={Link}` for a site page, `as="button"` for an action).
//   content  a link inside case-study copy: brand, underlined 4px below,
//            breaking anywhere so a long URL can't overflow; fades to 75% on
//            hover. Pass `as={m.a}`; PortableTextLink adds the external icon.
//   nav      the Craft section's "View all projects" below tab: link-label,
//            foreground, primary on hover and press, a 36px-tall tap target.
//            Pass a Motion link (`as={m.create(Link)}`).
//
// The `content` and `nav` kinds animate, so they need a Motion `as`; their
// Motion props are defaults a caller's own can override.

const VARIANTS = {
  action:  'btn-label text-primary underline',
  content: 'text-primary underline underline-offset-4 wrap-anywhere',
  nav:     'inline-flex items-center h-9 px-1.5 link-label no-underline',
} as const

const MOTION: Partial<Record<TextLinkVariant, Record<string, unknown>>> = {
  content: { whileHover: { opacity: LINK_HOVER_OPACITY }, transition: SPRING_SNAP },
  nav: {
    animate:    { color: 'var(--color-foreground)' },
    whileHover: { color: 'var(--color-primary)' },
    whileTap:   { color: 'var(--color-primary)' },
    transition: SPRING_SNAP,
  },
}

export type TextLinkVariant = keyof typeof VARIANTS

type TextLinkProps<C extends ElementType> = {
  as?: C
  variant: TextLinkVariant
  className?: string
} & Omit<ComponentPropsWithRef<C>, 'as' | 'variant' | 'className'>

export function TextLink<C extends ElementType = 'a'>({ as, variant, className, ...rest }: TextLinkProps<C>) {
  const Component: ElementType = as ?? 'a'
  const classes = className ? `${VARIANTS[variant]} ${className}` : VARIANTS[variant]
  return <Component {...MOTION[variant]} {...rest} className={classes} />
}
