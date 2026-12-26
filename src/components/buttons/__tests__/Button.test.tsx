// @vitest-environment jsdom
import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest'
import { render, cleanup } from '@testing-library/react'
import Button, { buttonClasses, type ButtonVariant } from '@/components/buttons/Button'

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
  ['brand', 'var(--color-primary-hover)'],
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

// Windows High Contrast drops every fill: a button with no border there reads as plain text.
// A new look has to be added here, or this file doesn't compile.
const LOOKS: Record<ButtonVariant, true> = {
  cta: true, brand: true, dark: true, glass: true, surface: true, 'back-to-top': true, sweep: true, ghost: true, close: true,
}

describe('Button in High Contrast', () => {
  it.each(Object.keys(LOOKS) as ButtonVariant[])('%s has an edge', variant => {
    expect(buttonClasses({ variant })).toMatch(/(?:^|\s)(?:forced-colors:)?border(?:-2)?(?:\s|$)/)
  })

  // A gradient leaves the system no colour to repaint, so the words would stand straight on the scene.
  it.each(['cta', 'sweep'] as const)('%s, a gradient, brings its own plate', variant => {
    expect(buttonClasses({ variant })).toContain('forced-colors:bg-[Canvas]')
  })
})

describe('Button keys', () => {
  it('presses on Space as Motion does on Enter, so a key press looks like a click', () => {
    render(<Button variant="brand" press="scale" />)
    const button = document.createElement('button')
    const fired: string[] = []
    for (const type of ['pointerdown', 'pointerup', 'pointercancel']) button.addEventListener(type, () => fired.push(type))
    const handler = (name: string) => seen.props[name] as (event: { key?: string; currentTarget: HTMLElement }) => void
    handler('onKeyDown')({ key: ' ', currentTarget: button })
    handler('onKeyDown')({ key: ' ', currentTarget: button })
    handler('onKeyUp')({ key: ' ', currentTarget: button })
    // Enter is Motion's own.
    handler('onKeyDown')({ key: 'Enter', currentTarget: button })
    expect(fired).toEqual(['pointerdown', 'pointerup'])

    // Focus leaves while it's held: the press is called off.
    handler('onKeyDown')({ key: ' ', currentTarget: button })
    handler('onBlur')({ currentTarget: button })
    expect(fired).toEqual(['pointerdown', 'pointerup', 'pointerdown', 'pointercancel'])
  })
})
