// @vitest-environment jsdom
import React from 'react'
import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest'
import { render, screen, cleanup, fireEvent, act } from '@testing-library/react'
import CopyEmailButton from '@/components/buttons/CopyEmailButton'

// m.* -> the plain tag, AnimatePresence -> its children, so it renders without Motion.
vi.mock('motion/react', () => ({
  m: new Proxy({}, {
    get: (_t, tag) => React.forwardRef(function MotionMock(props: Record<string, unknown>, ref: React.Ref<HTMLElement>) {
      const { children, initial, animate, exit, transition, whileTap, whileHover, variants, ...rest } = props
      return React.createElement(tag as string, { ref, ...rest }, children as React.ReactNode)
    }),
  }),
  AnimatePresence: ({ children }: { children: React.ReactNode }) => children,
}))

const EMAIL = 'someone@example.com'
const NAME = `Email me: copy ${EMAIL}`

beforeAll(() => {
  // jsdom lacks matchMedia, which usePrefersReducedMotion reads.
  window.matchMedia = window.matchMedia || (() => ({
    matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {},
  })) as unknown as typeof window.matchMedia
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.useRealTimers()
})

const labels = () =>
  [...screen.getByRole('button', { name: NAME }).querySelectorAll('.btn-label:not(.invisible)')].map((n) => n.textContent)

const press = async () => { await act(async () => { fireEvent.click(screen.getByRole('button', { name: NAME })) }) }

describe('CopyEmailButton', () => {
  it('reads "Email me"; a press copies the address, rolls to "Copied", says so and resets after 1.2s', async () => {
    const writeText = vi.fn(() => Promise.resolve())
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })

    vi.useFakeTimers()
    render(<CopyEmailButton email={EMAIL} />)
    expect(screen.getByRole('button', { name: NAME }).textContent).toContain('Email me')

    await press()

    expect(writeText).toHaveBeenCalledWith(EMAIL)
    expect(screen.getByRole('status').textContent).toBe('Email address copied')
    // The name stays put (the status says it's copied); the label shows "Copied".
    const button = screen.getByRole('button', { name: NAME })
    expect([...button.querySelectorAll('.btn-label:not(.invisible)')].map((n) => n.textContent)).toEqual(['Copied'])
    // One stroke-only glyph box (copy, tick and alert, each drawn or erased):
    // no fill, nothing painted behind it.
    const glyph = button.querySelector('svg')!
    expect(button.querySelectorAll('svg')).toHaveLength(1)
    expect(glyph.querySelectorAll('g')).toHaveLength(3)
    expect(glyph.getAttribute('fill')).toBe('none')
    expect(glyph.getAttribute('class')).not.toMatch(/\bbg-/)
    expect(glyph.getAttribute('style') ?? '').not.toMatch(/background/)

    // Back to "Email me" after 1.2s.
    act(() => { vi.advanceTimersByTime(1200) })
    expect(labels()).toEqual(['Email me'])
  })

  it('shows the address when the clipboard is blocked both ways, and keeps it up so it can still be read', async () => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('denied')) }, configurable: true })
    Object.defineProperty(document, 'execCommand', { value: () => false, configurable: true })

    vi.useFakeTimers()
    render(<CopyEmailButton email={EMAIL} />)
    await press()

    expect(screen.getByRole('status').textContent).toBe(`Couldn't copy it. My email is ${EMAIL}`)
    const button = screen.getByRole('button', { name: NAME })
    expect([...button.querySelectorAll('.btn-label:not(.invisible)')].map((n) => n.textContent)).toEqual([EMAIL])
    // The alert glyph is the error colour.
    expect(button.querySelector('svg g.text-destructive')).not.toBeNull()

    // The address stays up (it can't be selected on a phone) until the next press.
    act(() => { vi.advanceTimersByTime(10000) })
    expect(labels()).toEqual([EMAIL])
  })
})
