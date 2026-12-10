'use client'

import { SPRING_ENTRANCE, HERO_BUTTON_DELAY, HERO_CTA_SCALE } from '@/constants/animations'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'
import { scrollToElement } from '@/lib/scroll'
import Button from '@/components/buttons/Button'

export default function TestimonialsButton({ instant }: { instant: boolean }) {
  const prefersReduced = usePrefersReducedMotion()

  return (
    <Button
      initial={instant ? false : { opacity: 0, scale: HERO_CTA_SCALE }}
      animate={{ opacity: 1, scale: 1 }}
      // With a mouse, a press drops the hover lift; touch has no lift, so it scales.
      press="lift"
      // Entrance only: the hover and press use their own (Button's `lift`).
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
