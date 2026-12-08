'use client'

import type { Ref } from 'react'
import { m } from 'motion/react'
import { useButtonState, type ButtonState } from '@/hooks/useButtonState'
import { SPRING_SNAP, INSTANT } from '@/constants/animations'

interface CloseButtonStyle {
  backgroundColor: string
  borderColor: string
  boxShadow: string
  fill: string
}

const states: Record<ButtonState, CloseButtonStyle> = {
  default: {
    backgroundColor: 'var(--color-close-button)',
    borderColor:     'var(--color-close-button-border)',
    boxShadow:       'none',
    fill:            'var(--color-on-close-button)',
  },
  hover: {
    backgroundColor: 'var(--color-close-button-hover)',
    borderColor:     'var(--color-close-button-border-hover)',
    boxShadow:       'none',
    fill:            'var(--color-on-close-button-hover)',
  },
  pressed: {
    backgroundColor: 'var(--color-close-button-pressed)',
    borderColor:     'var(--color-close-button-border-pressed)',
    boxShadow:       'var(--shadow-close-pressed)',
    fill:            'var(--color-on-close-button-pressed)',
  },
}

// React 19: ref is a plain prop, so no forwardRef. Callers focus it on open.
export default function CloseButton({ ref, onClick }: { ref: Ref<HTMLButtonElement>; onClick: () => void }) {
  const { state, handlers } = useButtonState()

  return (
    <m.button
      ref={ref}
      onClick={onClick}
      {...handlers}
      animate={{
        backgroundColor: states[state].backgroundColor,
        borderColor:     states[state].borderColor,
        boxShadow:       states[state].boxShadow,
      }}
      // Hover is instant (hover restraint, design.md); only press keeps the snap spring.
      transition={state === 'pressed' ? SPRING_SNAP : INSTANT}
      aria-label="Close"
      className="flex items-center justify-center shrink-0 relative overflow-hidden size-11 rounded-control border-2 p-1.5"
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <path
          d="M18.1161 4.11612C18.6043 3.62796 19.3955 3.62796 19.8837 4.11612C20.3719 4.60427 20.3719 5.39554 19.8837 5.88369L13.7675 11.9999L19.8837 18.1161C20.3719 18.6043 20.3719 19.3955 19.8837 19.8837C19.3955 20.3719 18.6043 20.3719 18.1161 19.8837L11.9999 13.7675L5.88369 19.8837C5.39554 20.3719 4.60427 20.3719 4.11612 19.8837C3.62796 19.3955 3.62796 18.6043 4.11612 18.1161L10.2323 11.9999L4.11612 5.88369C3.62796 5.39554 3.62796 4.60427 4.11612 4.11612C4.60427 3.62796 5.39554 3.62796 5.88369 4.11612L11.9999 10.2323L18.1161 4.11612Z"
          fill={states[state].fill}
        />
      </svg>
    </m.button>
  )
}
