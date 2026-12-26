// @vitest-environment jsdom
import React from 'react'
import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import ContactButton from '@/components/buttons/ContactButton'

// m.* -> the plain tag, so the button renders without Motion's gestures.
vi.mock('motion/react', () => ({
  m: new Proxy({}, {
    get: (_t, tag) => React.forwardRef(function MotionMock(props: Record<string, unknown>, ref: React.Ref<HTMLElement>) {
      const { children, initial, animate, exit, transition, whileTap, whileHover, variants, ...rest } = props
      return React.createElement(tag as string, { ref, ...rest }, children as React.ReactNode)
    }),
  }),
  animate: vi.fn(),
}))

beforeAll(() => {
  // jsdom lacks matchMedia, which the reduced-motion and touch hooks read.
  window.matchMedia = window.matchMedia || (() => ({
    matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {},
  })) as unknown as typeof window.matchMedia
})

afterEach(() => { cleanup() })

describe('ContactButton', () => {
  it.each([false, true])('has an edge in High Contrast, which drops its fills (compact: %s)', compact => {
    render(<ContactButton compact={compact} onClick={() => {}} />)
    expect(screen.getByRole('button', { name: 'Contact' }).className).toMatch(/(?:^|\s)(?:forced-colors:)?border(?:\s|$)/)
  })
})
