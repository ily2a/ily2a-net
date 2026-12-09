// @vitest-environment jsdom
import React from 'react'
import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest'
import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import TestimonialsButton from '@/components/buttons/TestimonialsButton'
import { scrollToElement } from '@/lib/scroll'

// The smooth scroll itself is Motion's; only who gets focus matters here.
vi.mock('@/lib/scroll', () => ({ scrollToElement: vi.fn() }))

// m.* -> the plain tag, so the button renders without Motion's gestures.
vi.mock('motion/react', () => ({
  m: new Proxy({}, {
    get: (_t, tag) => React.forwardRef(function MotionMock(props: Record<string, unknown>, ref: React.Ref<HTMLElement>) {
      const { children, initial, animate, exit, transition, whileTap, whileHover, variants, ...rest } = props
      return React.createElement(tag as string, { ref, ...rest }, children as React.ReactNode)
    }),
  }),
}))

beforeAll(() => {
  // jsdom lacks matchMedia, which the reduced-motion and touch hooks read.
  window.matchMedia = window.matchMedia || (() => ({
    matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {},
  })) as unknown as typeof window.matchMedia
})

afterEach(() => { cleanup() })

describe('TestimonialsButton', () => {
  it('scrolls to the testimonials and moves focus there, so the next Tab carries on from them', () => {
    // Regression: it only scrolled, so focus stayed in the hero and the next
    // Tab jumped the page back up.
    render(
      <>
        <TestimonialsButton instant />
        <section id="testimonials" tabIndex={-1} />
      </>,
    )
    const button = screen.getByRole('button', { name: /echoes about me/i })
    button.focus()
    fireEvent.click(button)

    const section = document.getElementById('testimonials')
    expect(scrollToElement).toHaveBeenCalledWith(section, false)
    expect(document.activeElement).toBe(section)
  })
})
