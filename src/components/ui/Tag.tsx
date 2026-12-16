import type { ComponentPropsWithRef, ElementType } from 'react'

// The site's tag: a short label on a rounded-chip, 12px each side and 5px top
// and bottom inside a 1px edge, in text-tag (13px, 14px from xl). Both
// variants share that box and type, so they're the same size; only the
// colours differ.
//
//   outline  the capability cards' skills and tools: a tag-border edge.
//            A tool tag puts its 16px logo first, with `gap-1.5`.
//   brand    the project cards' and the case-study sidebar's tags: brand fill,
//            its edge clear so the fill runs under it.
//
// Tags sit in a list, so callers usually pass `as="li"`.

const VARIANTS = {
  outline: 'border-tag-border text-foreground',
  brand:   'border-clear bg-primary text-primary-foreground',
} as const

export type TagVariant = keyof typeof VARIANTS

type TagProps<C extends ElementType> = {
  as?: C
  variant: TagVariant
  className?: string
} & Omit<ComponentPropsWithRef<C>, 'as' | 'variant' | 'className'>

export function Tag<C extends ElementType = 'span'>({ as, variant, className, ...rest }: TagProps<C>) {
  const Component: ElementType = as ?? 'span'
  const classes = ['inline-flex items-center rounded-chip px-3 py-1.25 border text-tag', VARIANTS[variant], className].filter(Boolean).join(' ')
  return <Component {...rest} className={classes} />
}
