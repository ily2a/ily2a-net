'use client'

import { useCallback, useState, type ElementType, type PointerEvent, type ReactNode, type TouchEvent } from 'react'
import { m } from 'motion/react'
import { EASE_OUT } from '@/constants/animations'
import { useSpotlight } from '@/hooks/useSpotlight'

// GlassCard's `spotlight` (the capability cards): a brand glow under the
// content that follows the mouse, fading in over 0.3s on enter and out on
// leave. Touch has no hover, so the glow lights where the finger lands and
// fades when it lifts.
//
// Its own client module, so GlassCard still works in server components. The
// glow owns the card's ref and its mouse, pointer and touch handlers, and
// needs a positioned, clipped card (GlassCard's `grid`).
export default function GlassGlow({ as, className, children, ...rest }: {
  as?: ElementType
  className: string
  children?: ReactNode
} & Record<string, unknown>) {
  // useSpotlight caches the card's rect (ResizeObserver + scroll/resize), so
  // its RAF callback reads no layout, and writes --mx/--my onto the card.
  // The glow inherits those custom properties.
  const { ref, onMouseMove } = useSpotlight()
  const [opacity, setOpacity] = useState(0)

  // Hover is mouse/trackpad only. Pointer events say which input it was; the
  // mouse events a tap also fires don't, and turned the glow back on after the
  // finger lifted, leaving it stuck until the next tap elsewhere.
  const handlePointerEnter = useCallback((e: PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'touch') setOpacity(1)
  }, [])
  const handlePointerLeave = useCallback((e: PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'touch') setOpacity(0)
  }, [])

  // Touch: set the glow's position once, from the touch point.
  // e.currentTarget is the card, so no extra ref is needed.
  const handleTouchStart = useCallback((e: TouchEvent<HTMLElement>) => {
    const el    = e.currentTarget
    const rect  = el.getBoundingClientRect()
    const touch = e.touches[0]
    if (!touch) return
    el.style.setProperty('--mx', `${touch.clientX - rect.left}px`)
    el.style.setProperty('--my', `${touch.clientY - rect.top}px`)
    setOpacity(1)
  }, [])
  const handleTouchEnd = useCallback(() => setOpacity(0), [])

  const Component: ElementType = as ?? 'div'
  return (
    <Component
      {...rest}
      ref={ref}
      className={className}
      onMouseMove={onMouseMove}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <m.div
        className="pointer-events-none absolute inset-0 rounded-card"
        initial={{ opacity: 0 }}
        animate={{ opacity }}
        transition={{ duration: 0.3, ease: EASE_OUT }}
        style={{ background: 'radial-gradient(circle at var(--mx, 50%) var(--my, 50%), var(--color-brand-glow), var(--color-clear) 80%)' }}
      />
      {children}
    </Component>
  )
}
