'use client'

import { useEffect, useState, type ReactNode } from 'react'
import Image from 'next/image'
import { m } from 'motion/react'
import PreviewLink from '@/components/sections/PreviewLink'
import { BLUEPRINT_PLAY, BLUEPRINT_PRESS_SCALE, BLUEPRINT_REAL, BLUEPRINT_SLIDER_X, BLUEPRINT_SWITCH_X, BLUEPRINT_WAVE } from '@/constants/animations'
import { LIBRARY_NAME, LIBRARY_URL } from '@/constants/site'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'

/**
 * "ship" in the hero statement: a link to the component library. Its card draws
 * five components as blueprints that turn real one after the other, like the
 * cards on the library's home page, then keep being used while it's open.
 */
export default function LibraryLink({ children }: { children: ReactNode }) {
  return (
    <PreviewLink href={LIBRARY_URL} label="my component library" card={<Library />}>
      {children}
    </PreviewLink>
  )
}

function Library() {
  return (
    <>
      <span className="flex items-center gap-3">
        <Image src="/favicons/favicon.svg" alt="" width={40} height={40} className="size-10 shrink-0" />
        <span className="flex flex-col gap-0.5">
          <span className="text-handle text-foreground">{LIBRARY_NAME}</span>
          <span className="text-caption text-muted-foreground">This site’s components, yours to use</span>
        </span>
      </span>
      <Blueprint />
    </>
  )
}

// The components, in the order they take their turns.
const PARTS = 5

/**
 * Counts the turns taken since the card opened. The first round turns the
 * blueprints real, quickly; after a pause, the components keep being used one
 * at a time for as long as the card is open. Reduced motion: all real, still.
 */
function useTurns(reduced: boolean) {
  const [turns, setTurns] = useState(0)
  useEffect(() => {
    if (reduced) return
    const wait = turns === 0 ? BLUEPRINT_WAVE.start
      : turns < PARTS ? BLUEPRINT_WAVE.step
      : turns === PARTS ? BLUEPRINT_PLAY.start
      : BLUEPRINT_PLAY.step
    const timer = window.setTimeout(() => setTurns(turns + 1), wait * 1000)
    return () => window.clearTimeout(timer)
  }, [turns, reduced])
  return reduced ? PARTS : turns
}

// A part that moves (a thumb, a tick) follows its fill.
const FOLLOW = { ...BLUEPRINT_REAL, delay: BLUEPRINT_WAVE.late }

function Blueprint() {
  const turns = useTurns(usePrefersReducedMotion())
  // How many turns a part has had: none = still a blueprint, then on, off, on…
  const had = (part: number) => Math.max(0, Math.ceil((turns - part) / PARTS))
  const real = (part: number) => ({ opacity: had(part) > 0 ? 1 : 0 })
  const isOn = (part: number) => had(part) % 2 === 1
  const on = (part: number) => ({ opacity: isOn(part) ? 1 : 0 })
  const off = (part: number) => ({ opacity: had(part) > 0 && !isOn(part) ? 1 : 0 })
  const sliderX = had(4) === 0 ? 0 : isOn(4) ? BLUEPRINT_SLIDER_X.far : BLUEPRINT_SLIDER_X.near

  return (
    <m.svg
      viewBox="0 0 256 68"
      // As wide as the header, without adding to the card's own width.
      className="w-0 min-w-full h-auto"
      fill="none"
    >
      {/* The blueprint: dashed outlines, there from the start */}
      {[
        <rect key="button" x="0.5" y="0.5" width="95" height="35" rx="8" />,
        <rect key="switch" x="120.5" y="6.5" width="43" height="23" rx="11.5" />,
        <rect key="checkbox" x="190.5" y="8.5" width="19" height="19" rx="5" />,
        <circle key="radio" cx="246" cy="18" r="9.5" />,
        <path key="slider" d="M16 60h240M15.5 60a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0" />,
      ].map((outline, part) => (
        <m.g
          key={outline.key}
          className="stroke-blueprint"
          strokeDasharray="3 3"
          initial={false}
          animate={{ opacity: had(part) > 0 ? 0 : 1 }}
          transition={BLUEPRINT_REAL}
        >
          {outline}
        </m.g>
      ))}

      {/* Button: each press gives, and swaps its label. The key replays the press. */}
      <m.g initial={false} animate={real(0)} transition={BLUEPRINT_REAL}>
        <m.g key={had(0)} initial={{ scale: had(0) > 1 ? BLUEPRINT_PRESS_SCALE : 1 }} animate={{ scale: 1 }} transition={BLUEPRINT_REAL}>
          <rect width="96" height="36" rx="8" className="fill-primary" />
          <text x="48" y="22.5" textAnchor="middle" className="text-tag fill-primary-foreground">{had(0) > 0 && !isOn(0) ? 'Shipped' : 'Ship it'}</text>
        </m.g>
      </m.g>

      {/* Switch */}
      <m.g initial={false} animate={real(1)} transition={BLUEPRINT_REAL}>
        <rect x="120" y="6" width="44" height="24" rx="12" className="fill-blueprint-track" />
        <m.rect initial={false} animate={on(1)} transition={BLUEPRINT_REAL} x="120" y="6" width="44" height="24" rx="12" className="fill-primary" />
        <m.g initial={false} animate={{ x: isOn(1) ? BLUEPRINT_SWITCH_X : 0 }} transition={FOLLOW}>
          <circle cx="132" cy="18" r="9" className="fill-primary-foreground" />
          <m.circle initial={false} animate={off(1)} transition={BLUEPRINT_REAL} cx="132" cy="18" r="9" className="fill-primary" />
        </m.g>
      </m.g>

      {/* Checkbox */}
      <m.g initial={false} animate={real(2)} transition={BLUEPRINT_REAL}>
        <rect x="191" y="9" width="18" height="18" rx="4" className="stroke-primary" strokeWidth="2" />
        <m.rect initial={false} animate={on(2)} transition={BLUEPRINT_REAL} x="190" y="8" width="20" height="20" rx="5" className="fill-primary" />
        <m.path
          initial={false}
          animate={{ pathLength: isOn(2) ? 1 : 0, opacity: isOn(2) ? 1 : 0 }}
          transition={FOLLOW}
          d="m195.5 18.5 3 3 6-7"
          className="stroke-primary-foreground"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </m.g>

      {/* Radio */}
      <m.g initial={false} animate={real(3)} transition={BLUEPRINT_REAL}>
        <circle cx="246" cy="18" r="9" className="stroke-primary" strokeWidth="2" />
        <m.circle initial={false} animate={{ scale: isOn(3) ? 1 : 0 }} transition={FOLLOW} cx="246" cy="18" r="4.5" className="fill-primary" />
      </m.g>

      {/* Slider: the fill runs to the thumb's centre */}
      <m.g initial={false} animate={real(4)} transition={BLUEPRINT_REAL}>
        <rect y="58" width="256" height="4" rx="2" className="fill-blueprint-track" />
        <m.rect
          initial={false}
          animate={{ scaleX: sliderX / BLUEPRINT_SLIDER_X.far }}
          transition={FOLLOW}
          style={{ originX: 0 }}
          x="8"
          y="58"
          width={BLUEPRINT_SLIDER_X.far}
          height="4"
          className="fill-primary"
        />
        <rect y="58" width="10" height="4" rx="2" className="fill-primary" />
        <m.circle initial={false} animate={{ x: sliderX }} transition={FOLLOW} cx="8" cy="60" r="8" className="fill-foreground" />
      </m.g>
    </m.svg>
  )
}
