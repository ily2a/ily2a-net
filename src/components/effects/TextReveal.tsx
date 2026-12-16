'use client'

import { Fragment, memo, useMemo, type ReactNode } from 'react'
import { m } from 'motion/react'
import { BLUR_CLEAR, BLUR_REVEAL, SHIFT_8, TEXT_REVEAL_STAGGER, textRevealSpring } from '@/constants/animations'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'

/** A phrase of the text rendered by the caller (a link, say) and revealed as one word. */
export interface TextRevealSlot {
  /** Words of `text` to hand to `render`. Punctuation right after the last one
   *  ("dark side.") stays in the same unit, outside `render`, so the two never
   *  wrap apart. */
  phrase: string
  render: (phrase: string) => ReactNode
  /** Classes for the unit's animated span. */
  className?: string
}

interface TextRevealProps {
  text: string
  className?: string
  scale?: number
  initialDelay?: number
  instant: boolean
  slots?: readonly TextRevealSlot[]
}

interface Unit { key: string; index: number; content: ReactNode; className?: string }

function toUnits(text: string, slots: readonly TextRevealSlot[] = []): Unit[] {
  const words = text.split(' ')
  const units: Unit[] = []

  for (let wi = 0; wi < words.length; wi++) {
    const slot = slots.find(({ phrase }) => phrase.split(' ').every((p, pi, all) =>
      pi < all.length - 1 ? words[wi + pi] === p : words[wi + pi]?.startsWith(p)))
    if (slot) {
      const phrase   = slot.phrase.split(' ')
      const last     = phrase.length - 1
      const trailing = (words[wi + last] ?? '').slice(phrase[last]?.length ?? 0)
      units.push({ key: `slot-${wi}`, index: wi, content: <>{slot.render(slot.phrase)}{trailing}</>, className: slot.className })
      wi += last
    } else {
      // Words can repeat in a sentence, so the index keeps keys unique. Position
      // is stable too: the units come from immutable text, never reordered.
      units.push({ key: `${words[wi]}-${wi}`, index: wi, content: words[wi] })
    }
  }
  return units
}

const TextReveal = memo(function TextReveal({ text, className, scale = 1, initialDelay = 0, instant, slots }: TextRevealProps) {
  const units          = useMemo(() => toUnits(text, slots), [text, slots])
  const prefersReduced = usePrefersReducedMotion()
  const skip           = instant || prefersReduced

  return (
    <p className={className}>
      {units.map((unit, ui) => (
        <Fragment key={unit.key}>
          {/* A real space (not margin) between words, so Google, copy-paste
              and screen readers get a properly spaced sentence. */}
          {ui > 0 && ' '}
          <m.span
            className={unit.className ? `inline-block ${unit.className}` : 'inline-block'}
            initial={skip ? false : { opacity: 0, filter: BLUR_REVEAL, y: SHIFT_8, scale }}
            animate={{ opacity: 1, filter: BLUR_CLEAR, y: 0, scale: 1 }}
            transition={textRevealSpring(scale !== 1, skip ? 0 : initialDelay + unit.index * TEXT_REVEAL_STAGGER)}
          >
            {unit.content}
          </m.span>
        </Fragment>
      ))}
    </p>
  )
})

export default TextReveal
