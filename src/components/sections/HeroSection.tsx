'use client'

import { useEffect, useMemo, useRef, type ReactNode, type RefObject } from 'react'
import BookingButton from '@/components/booking/BookingButton'
import TestimonialsButton from '@/components/buttons/TestimonialsButton'
import TextReveal, { type TextRevealSlot } from '@/components/effects/TextReveal'
import GitHubLink from '@/components/sections/GitHubLink'
import LibraryLink from '@/components/sections/LibraryLink'
import type { GitHubActivity } from '@/lib/github'
import { markHeroIntroPlayed, useHeroIntroPlayed } from '@/hooks/useHeroIntroPlayed'
import HeroDoor from '@/components/backgrounds/HeroDoor'

/**
 * Wrapped text keeps its box at the column's full width, so a centred column
 * leans left by the slack after its longest line. Shrink the column to its
 * widest content (longest text line or the buttons) so the block's visible
 * edges sit symmetrically. Range rects give the text's real extents.
 * This runs after the first paint, so from md up the column's class already
 * holds the width it lands on (475px, `md:w-118.75`, in loading.tsx too), or
 * the name would show left of its place and jump. New text: update both.
 */
function useHugContentWidth(columnRef: RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const column = columnRef.current
    if (!column) return
    let frame = 0
    const fit = () => {
      column.style.width = ''
      // Screen-reader-only text (the GitHub link's ", opens in new tab") is
      // clipped to 1px but its text box still runs on unwrapped, and a Range
      // counts it: take it out of the flow while measuring.
      const srOnly = Array.from(column.querySelectorAll<HTMLElement>('.sr-only'))
      for (const el of srOnly) el.style.display = 'none'
      const left  = column.getBoundingClientRect().left
      const range = document.createRange()
      let right   = left
      for (const child of Array.from(column.children)) {
        range.selectNodeContents(child)
        right = Math.max(right, range.getBoundingClientRect().right)
      }
      for (const el of srOnly) el.style.display = ''
      // +1px so sub-pixel rounding can't push the longest line's last word down.
      column.style.width = `${Math.ceil(right - left) + 1}px`
    }
    const schedule = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(fit)
    }
    fit()
    document.fonts?.ready.then(schedule)
    window.addEventListener('resize', schedule)
    // New text (an edit, a different line) needs a fresh measure, or it gets
    // squeezed into the old width and wraps onto an extra line.
    const observer = new MutationObserver(schedule)
    observer.observe(column, { childList: true, subtree: true, characterData: true })
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', schedule)
      observer.disconnect()
    }
  }, [columnRef])
}

export default function HeroSection({ children, github = null }: { children?: ReactNode; github?: GitHubActivity | null }) {
  const introPlayed = useHeroIntroPlayed()
  const columnRef   = useRef<HTMLDivElement>(null)
  // "ship" links to the component library, "dark side" to GitHub, each with a
  // card on hover.
  const links = useMemo<TextRevealSlot[]>(() => [
    { phrase: 'ship', render: (phrase) => <LibraryLink>{phrase}</LibraryLink> },
    { phrase: 'dark side', render: (phrase) => <GitHubLink activity={github}>{phrase}</GitHubLink> },
  ], [github])
  useHugContentWidth(columnRef)
  // Only reaching the hero counts as seeing its intro: a visitor who lands on
  // a case study first still gets it the first time they come home.
  useEffect(() => { markHeroIntroPlayed() }, [])

  return (
    <section
      id="hero"
      tabIndex={-1}
      className="relative min-h-screen flex items-start pt-30 px-4 pb-7 md:items-center-safe md:pt-0 md:pb-hero-lift md:px-10 lg:px-16"
    >
      <HeroDoor />
      {/* From md up the block is centred in the top two-thirds of the
          viewport, so its middle sits at one-third of the height and the
          bottom third stays clear. `safe` falls back to top alignment if a
          short viewport can't fit it. Phones keep the top-aligned layout. */}
      <div className="relative z-10 w-full flex justify-center">
        {/* Spacing is tuned per breakpoint so the VISIBLE gaps (baseline to
            cap top or button edge) hold at 28px name → label, 36px label →
            statement and 36px statement → buttons as the type scales. The
            role and statement classes stop growing at lg, so these hold at xl. */}
        <div ref={columnRef} data-hero-text="" className="w-full max-w-170 md:w-118.75 flex flex-col">
          {children}
          <p className="text-hero-role text-muted-foreground mt-4 md:mt-3.5 lg:mt-2.75">Design Engineer</p>
          <TextReveal
            text="Couldn’t use software without tearing it apart. Went into design, learned to ship, still ended up on the dark side."
            className="text-hero-lead mt-5.5 md:mt-5.25 lg:mt-5"
            instant={introPlayed}
            slots={links}
          />
          <div className="flex gap-3 mt-7">
            <BookingButton static={introPlayed} />
            <TestimonialsButton instant={introPlayed} />
          </div>
        </div>
      </div>
    </section>
  )
}
