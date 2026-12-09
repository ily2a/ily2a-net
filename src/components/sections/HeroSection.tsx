'use client'

import { useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react'
import { m } from 'motion/react'
import BookingButton from '@/components/booking/BookingButton'
import TestimonialsButton from '@/components/buttons/TestimonialsButton'
import TextReveal, { type TextRevealSlot } from '@/components/effects/TextReveal'
import GitHubLink from '@/components/sections/GitHubLink'
import type { GitHubActivity } from '@/lib/github'
import { markHeroIntroPlayed, useHeroIntroPlayed } from '@/hooks/useHeroIntroPlayed'
import { HERO_BG } from '@/constants/tokens'
import HeroBg from '@/components/backgrounds/HeroBg'
import { EASE_OUT } from '@/constants/animations'

function HeroBackground() {
  const [bgReady, setBgReady] = useState(false)

  return (
    <m.div
      aria-hidden="true"
      initial={{ opacity: 0 }}
      animate={{ opacity: 0.5 }}
      transition={{ duration: 0.5, ease: EASE_OUT }}
      className="absolute inset-0"
    >
      <HeroBg
        gradientColors={HERO_BG}
        angle={45}
        noise={0.14}
        blindCount={20}
        blindMinWidth={60}
        mouseDampening={0.2}
        spotlightRadius={0.6}
        spotlightSoftness={1.2}
        spotlightOpacity={0.8}
        autoSpeed={0.35}
        attractRadius={0.35}
        onFirstFrame={() => setBgReady(true)}
      />
      {/* Gradient placeholder sits ON TOP of the canvas as a normal-alpha
          overlay (not a lighten backdrop) so it crossfades away to reveal the
          canvas without the additive brightness spike that caused a load flash.
          pointer-events-none so this decorative layer (still in the DOM at
          opacity 0) never takes the pointer. */}
      <m.div
        className="absolute inset-0 pointer-events-none"
        initial={{ opacity: 1 }}
        animate={{ opacity: bgReady ? 0 : 1 }}
        transition={{ duration: 0.24, ease: EASE_OUT }}
        style={{
          background:
            'linear-gradient(135deg, var(--color-hero-bg-1) 0%, var(--color-hero-bg-2) 40%, var(--color-hero-bg-3) 75%, var(--color-hero-bg-4) 100%)',
        }}
      />
    </m.div>
  )
}

/**
 * Wrapped text keeps its box at the column's full width, so a centred column
 * leans left by the slack after its longest line. Shrink the column to its
 * widest content (longest text line or the buttons) so the block's visible
 * edges sit symmetrically. Range rects give the text's real extents.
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
  // "dark side" links to GitHub, with the contributions card on hover.
  const darkSide = useMemo<TextRevealSlot>(() => ({
    phrase: 'dark side',
    render: (phrase) => <GitHubLink activity={github}>{phrase}</GitHubLink>,
  }), [github])
  useHugContentWidth(columnRef)
  // Only reaching the hero counts as seeing its intro: a visitor who lands on
  // a case study first still gets it the first time they come home.
  useEffect(() => { markHeroIntroPlayed() }, [])

  return (
    <section
      id="hero"
      tabIndex={-1}
      className="relative min-h-screen flex items-start pt-30 px-4 pb-7 md:items-center-safe md:pt-0 md:pb-[calc(100vh/3)] md:px-10 lg:px-16"
    >
      <HeroBackground />
      {/* From md up the block is centred in the top two-thirds of the
          viewport, so its middle sits at one-third of the height and the
          bottom third stays clear. `safe` falls back to top alignment if a
          short viewport can't fit it. Phones keep the top-aligned layout. */}
      <div className="relative z-10 w-full flex justify-center">
        {/* Spacing is tuned per breakpoint so the VISIBLE gaps (baseline to
            cap top or button edge) hold at 28px name → label, 36px label →
            statement and 36px statement → buttons as the type scales. The
            role and statement classes stop growing at lg, so these hold at xl. */}
        <div ref={columnRef} className="w-full max-w-170 flex flex-col">
          {children}
          <p className="text-hero-role text-text-secondary mt-4 md:mt-3.5 lg:mt-2.75">Design Engineer</p>
          <TextReveal
            text="I started in design and learned to ship. Couldn’t use software without taking it apart, that’s how I ended up on the dark side."
            className="text-hero-lead mt-5.5 md:mt-5"
            instant={introPlayed}
            slot={darkSide}
          />
          <div className="flex gap-3 mt-7 md:mt-6.75 lg:mt-7">
            <BookingButton static={introPlayed} />
            <TestimonialsButton instant={introPlayed} />
          </div>
        </div>
      </div>
    </section>
  )
}
