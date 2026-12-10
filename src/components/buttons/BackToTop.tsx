'use client'

import { useEffect, useState } from 'react'
import { AnimatePresence } from 'motion/react'
import { SHIFT_12, SPRING_SNAP } from '@/constants/animations'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'
import { scrollToY } from '@/lib/scroll'
import Button from '@/components/buttons/Button'

export default function BackToTop() {
  const [visible, setVisible]    = useState(false)
  const prefersReduced           = usePrefersReducedMotion()

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 400)
    // sync once: page may mount already scrolled (restoration, hash deep-link) — can't read scrollY during SSR.
    // react-doctor-disable-next-line react-doctor/no-initialize-state
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <AnimatePresence>
      {visible && (
        <Button
          onClick={() => scrollToY(0, prefersReduced)}
          spotlight
          press="scale"
          initial={{ opacity: 0, y: SHIFT_12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: SHIFT_12 }}
          transition={SPRING_SNAP}
          aria-label="Back to top"
          size="icon"
          variant="back-to-top"
          className="fixed bottom-30 right-4 lg:bottom-6 lg:right-6 z-float gap-2 lg:w-auto lg:btn-pill btn-label overflow-hidden select-none"
        >
          <svg className="relative z-10" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 19V5M5 12l7-7 7 7"/>
          </svg>
          <span className="relative z-10 hidden lg:inline">Back to top</span>
        </Button>
      )}
    </AnimatePresence>
  )
}
