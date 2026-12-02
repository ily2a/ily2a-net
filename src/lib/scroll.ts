import { animate, type AnimationPlaybackControls } from 'motion/react'
import { EASE_SCROLL, SCROLL_DURATION } from '@/constants/animations'

// Shared smooth-scroll helper. Uses Motion's animate() instead of
// scrollIntoView({ behavior: 'smooth' }) because the browser API exposes no
// duration control and iOS Safari defaults to a much faster scroll than the
// rest of the site's motion language.

// Module-level controller so concurrent calls (e.g. user clicks ToC link
// while a programmatic scroll is mid-animate) don't both write to
// window.scrollY from competing RAF loops. The latest call wins.
let current: AnimationPlaybackControls | null = null

export function scrollToY(y: number, prefersReduced: boolean): void {
  current?.stop()
  current = null
  if (prefersReduced) { window.scrollTo(0, y); return }
  const controls = animate(window.scrollY, y, {
    duration: SCROLL_DURATION,
    ease:     EASE_SCROLL,
    onUpdate: (v) => window.scrollTo(0, v),
    onComplete: () => { if (current === controls) current = null },
    onStop:     () => { if (current === controls) current = null },
  })
  current = controls
}

export function scrollToElement(el: Element | null, prefersReduced: boolean): void {
  if (!el) return
  // Land where a native #hash jump would: short of the target by its
  // scroll-margin-top (scroll-mt-4 on the case-study headings), not flush
  // with the top edge. Elements without one are unaffected.
  const margin = parseFloat(window.getComputedStyle(el).scrollMarginTop) || 0
  scrollToY(el.getBoundingClientRect().top + window.scrollY - margin, prefersReduced)
}
