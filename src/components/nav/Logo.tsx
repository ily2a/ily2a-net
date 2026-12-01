'use client'

import Image from 'next/image'
import { m } from 'motion/react'
import { useButtonState, type ButtonState } from '@/hooks/useButtonState'

const STATES: ButtonState[] = ['default', 'hover', 'pressed']

export default function Logo({ onClick }: { onClick: () => void }) {
  const { state, handlers } = useButtonState()

  return (
    <m.button
      onClick={onClick}
      {...handlers}
      aria-label="ily2a home"
      className="inline-flex shrink-0 relative w-16 h-8"
    >
      {STATES.map((s) => (
        // next/image serves .svg files as-is (no optimisation pass).
        // CSS opacity crossfade is a sanctioned exception (see design.md) —
        // nesting m.div inside m.button breaks Motion gesture detection on mobile.
        <Image
          key={s}
          src={`/assets/logo-${s}.svg`}
          alt=""
          aria-hidden="true"
          width={64}
          height={32}
          className={`block inset-0 pointer-events-none transition-opacity duration-[80ms] ease-out ${s === 'default' ? 'relative' : 'absolute'} ${state === s ? 'opacity-100' : 'opacity-0'}`}
        />
      ))}
    </m.button>
  )
}
