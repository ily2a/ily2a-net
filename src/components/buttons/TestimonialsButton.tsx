'use client'

import { SPRING_SNAP, SPRING_ENTRANCE, HERO_BUTTON_DELAY, HOVER_LIFT, INSTANT } from '@/constants/animations'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'
import { useIsTouch } from '@/hooks/useIsTouch'
import { scrollToElement } from '@/lib/scroll'
import Button from '@/components/buttons/Button'

export default function TestimonialsButton({ instant }: { instant: boolean }) {
  const prefersReduced = usePrefersReducedMotion()
  // With a mouse, a press drops the hover lift; touch has no lift, so it scales.
  const isTouch        = useIsTouch()

  return (
    <Button
      initial={instant ? false : { opacity: 0, scale: 0.5 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={{
        ...HOVER_LIFT,
        borderColor: 'var(--color-border-hover)',
        // Instant in and out (hover restraint, design.md). `out: true` makes
        // mouse-out use it too, not the delayed entrance spring below.
        transition: { ...INSTANT, out: true },
      }}
      whileTap={{
        ...(isTouch ? { scale: 0.97 } : { y: 0 }),
        // Press and release both snap.
        transition: { ...SPRING_SNAP, out: true },
      }}
      // Entrance only: gestures return through their own `out` transitions.
      transition={{ ...SPRING_ENTRANCE, delay: instant ? 0 : HERO_BUTTON_DELAY }}
      onClick={() => {
        const section = document.getElementById('testimonials')
        scrollToElement(section, prefersReduced)
        // Focus follows the scroll, as with the nav's buttons, so the next Tab
        // carries on from the testimonials instead of jumping back to the hero.
        section?.focus({ preventScroll: true })
      }}
      variant="glass"
    >
      <span className="btn-label">Echoes about me</span>
    </Button>
  )
}
