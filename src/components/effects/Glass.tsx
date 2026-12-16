import type { ComponentPropsWithRef, ElementType, ReactNode } from 'react'
import GlassGlow from '@/components/effects/GlassGlow'

// The site's glass. Every frosted surface is one of two materials:
//
//   card  in-page cards and the hero's preview cards: blur-glass (32px), 180% saturate,
//         shadow-glass-card, under a 1px glass-border edge and rounded-card.
//         → GlassCard
//   bar   floating chrome that moving content passes under (the navbar, the
//         cursor): denser, blur-bar (20px) at 300% saturate, shadow-glass-edge.
//         → GlassBar for the navbar; the cursor uses GLASS_BAR on its own
//           animated element.
//
// Blur only through the backdrop-* utilities: a hand-written backdrop-filter +
// -webkit-backdrop-filter pair gets collapsed by the CSS pipeline to the
// -webkit- one, which only Safari reads.

/** The bar material, for an element that brings its own fill, edge and shape. */
export const GLASS_BAR = 'backdrop-blur-bar backdrop-saturate-300 shadow-glass-edge'

type GlassCardProps<C extends ElementType> = {
  as?: C
  /** Floats over the page (the hero's preview cards): the darker frosted fill
   *  instead of the faint in-page one, so it reads over any section. */
  overlay?: boolean
  /** One of a grid of cards (testimonials, capabilities): 20px padding (24
   *  from tab), 16px gap, and the lighter blur-glass-grid (16px) below tab, where several
   *  are on screen at once. */
  grid?: boolean
  /** A brand glow that follows the mouse, or lights where a finger lands (the
   *  capability cards). With `grid`, which positions and clips it. Drawn by
   *  GlassGlow, a client module, so GlassCard still works in server
   *  components; the glow takes the card's ref and its pointer handlers. */
  spotlight?: boolean
  className?: string
} & Omit<ComponentPropsWithRef<C>, 'as' | 'overlay' | 'grid' | 'spotlight' | 'className'>

export function GlassCard<C extends ElementType = 'div'>({
  as, overlay = false, grid = false, spotlight = false, className, ...rest
}: GlassCardProps<C>) {
  const classes = [
    'rounded-card border border-glass-border',
    overlay ? 'bg-surface-blur' : 'bg-glass-bg',
    grid
      ? 'relative overflow-hidden flex flex-col gap-4 p-5 tab:p-6 backdrop-blur-glass-grid tab:backdrop-blur-glass'
      : 'backdrop-blur-glass',
    'backdrop-saturate-180 shadow-glass-card',
    className,
  ].filter(Boolean).join(' ')
  if (spotlight) return <GlassGlow {...rest} as={as} className={classes} />
  const Component: ElementType = as ?? 'div'
  return <Component {...rest} className={classes} />
}

/** The navbar's bar: 64px tall, its content centred. Width and placement
 *  come from the caller. */
export function GlassBar({ children, className }: { children: ReactNode; className: string }) {
  return (
    <div className={`relative overflow-hidden h-16 rounded-card bg-surface-glass ${GLASS_BAR} ${className}`}>
      <div className="flex items-center justify-center w-full h-full">
        {children}
      </div>
    </div>
  )
}
