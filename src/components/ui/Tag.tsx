import type { ComponentPropsWithRef, ElementType } from 'react'

// The site's tag: a short label on a rounded-chip.
//
//   outline  the capability cards' skills and tools: a 1px tag-border edge,
//            text-tag. A tool tag puts its 16px logo first, with `gap-1.5`.
//   brand    the project cards' and the case-study sidebar's tags: brand fill,
//            text-caption, at least 28px tall.
//
// Tags sit in a list, so callers usually pass `as="li"`.

const VARIANTS = {
  outline: 'px-3 py-1.25 border border-tag-border text-tag text-text-primary',
  brand:   'min-h-7 px-2.5 bg-brand text-on-brand text-caption',
} as const

export type TagVariant = keyof typeof VARIANTS

type TagProps<C extends ElementType> = {
  as?: C
  variant: TagVariant
  className?: string
} & Omit<ComponentPropsWithRef<C>, 'as' | 'variant' | 'className'>

export function Tag<C extends ElementType = 'span'>({ as, variant, className, ...rest }: TagProps<C>) {
  const Component: ElementType = as ?? 'span'
  const classes = ['inline-flex items-center rounded-chip', VARIANTS[variant], className].filter(Boolean).join(' ')
  return <Component {...rest} className={classes} />
}
