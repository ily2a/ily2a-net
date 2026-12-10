import type { ComponentPropsWithRef, ElementType, ReactNode } from 'react'

// Every page section's shell: the page gutter (16 → tab 40 → desk 56 → xl 80),
// the vertical padding (28 → tab 32 → desk 40), and a centred column (max-w-column
// until tab, the full width, then max-w-page from xl) stacking its blocks 20px
// apart (32 from tab). Craft, Capabilities, Testimonials, Contact and the
// loading skeleton.

type SectionProps = {
  /** Drawn behind the column (a WebGL background): the section clips it and
   *  the column sits above it. */
  background?: ReactNode
  /** The last section on a page: 124px of bottom padding so the floating
   *  navbar never covers its end. */
  clearNav?: boolean
  className?: string
  children: ReactNode
} & Omit<ComponentPropsWithRef<'section'>, 'className' | 'children'>

export function Section({ background, clearNav = false, className, children, ...rest }: SectionProps) {
  const layered = background !== undefined
  const section = [
    'w-full',
    layered && 'relative overflow-hidden',
    'flex justify-center px-4 tab:px-10 desk:px-14 xl:px-20',
    clearNav ? 'pt-7 pb-31 tab:pt-8 desk:pt-10' : 'py-7 tab:py-8 desk:py-10',
    className,
  ].filter(Boolean).join(' ')
  const column = [
    'w-full max-w-column',
    layered && 'relative z-[1]',
    'flex flex-col gap-5 tab:gap-8 tab:max-w-none xl:max-w-page',
  ].filter(Boolean).join(' ')
  return (
    <section {...rest} className={section}>
      {background}
      <div className={column}>{children}</div>
    </section>
  )
}

type SectionHeaderProps<C extends ElementType> = {
  /** The wrapper: `m.div` to animate the header in (Contact). */
  as?: C
  title: ReactNode
  /** The title's element: h2 by default, h1 where the section is the page (/craft). */
  headingAs?: ElementType
  description: ReactNode
  /** Sits at the end of the title's row (Craft's "View all projects"). Passing
   *  it, even as null, puts the title in that row. */
  action?: ReactNode
} & Omit<ComponentPropsWithRef<C>, 'as' | 'title' | 'children'>

/** A section's title (heading-section) over its one-line description (text-md). */
export function SectionHeader<C extends ElementType = 'div'>({
  as, title, headingAs: Heading = 'h2', description, action, ...rest
}: SectionHeaderProps<C>) {
  const Wrapper: ElementType = as ?? 'div'
  const heading = <Heading className="heading-section text-text-primary">{title}</Heading>
  return (
    <Wrapper {...rest} className="flex flex-col gap-2">
      {action === undefined ? heading : (
        <div className="flex justify-between items-baseline">
          {heading}
          {action}
        </div>
      )}
      <p className="text-md text-text-secondary">{description}</p>
    </Wrapper>
  )
}
