// @vitest-environment jsdom
import React from 'react'
import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest'
import { render, cleanup } from '@testing-library/react'
import Button, { type ButtonVariant } from '@/components/buttons/Button'

// m.button records the props it's given, so the tests read what Motion is
// asked to do. The hover itself is Motion's (mouse, trackpad or pen only).
const seen = vi.hoisted(() => ({ props: {} as Record<string, unknown> }))
vi.mock('motion/react', () => ({
  m: {
    button: (props: Record<string, unknown>) => {
      seen.props = props
      return <button />
    },
  },
}))

beforeAll(() => {
  // jsdom lacks matchMedia, which the touch hook reads.
  window.matchMedia = window.matchMedia || (() => ({
    matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {},
  })) as unknown as typeof window.matchMedia
})

afterEach(() => { cleanup() })

const FILLS: [ButtonVariant, string][] = [
  ['brand', 'var(--color-brand-hover)'],
  ['dark', 'var(--color-spotlight-button-dark-hover)'],
  ['back-to-top', 'var(--color-back-to-top-hover)'],
]

describe('Button hover fill', () => {
  it.each(FILLS)('%s changes fill on hover, instantly both ways, and keeps the caller\'s entrance', (variant, fill) => {
    const entrance = { duration: 1, delay: 2 }
    render(<Button variant={variant} press="scale" animate={{ opacity: 1 }} transition={entrance} />)
    // `out: true`: leaving uses this transition too, not the entrance's delay.
    expect(seen.props.whileHover).toEqual({ backgroundColor: fill, transition: { duration: 0, out: true } })
    expect(seen.props.animate).toEqual({ opacity: 1 })
    expect(seen.props.transition).toBe(entrance)
  })

  it('leaves the other variants\' fill alone', () => {
    render(<Button variant="sweep" press="scale" />)
    expect(seen.props.whileHover).toBeUndefined()
    render(<Button variant="glass" press="lift" />)
    expect(seen.props.whileHover).not.toHaveProperty('backgroundColor')
  })

  it('lets a caller\'s own whileHover win', () => {
    render(<Button variant="brand" whileHover={{ opacity: 1 }} />)
    expect(seen.props.whileHover).toEqual({ opacity: 1 })
  })
})
