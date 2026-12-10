// @vitest-environment jsdom
import React from 'react'
import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest'
import { render, screen, cleanup, fireEvent, act } from '@testing-library/react'
import PasswordGate from '@/components/auth/PasswordGate'

// m.* -> the plain tag, cached so re-renders keep the same elements.
// AnimatePresence renders its children as they are, with no exit delay.
const motionTags = vi.hoisted(() => new Map<string, React.ForwardRefExoticComponent<React.PropsWithoutRef<Record<string, unknown>> & React.RefAttributes<HTMLElement>>>())

vi.mock('motion/react', () => ({
  m: new Proxy({}, {
    get: (_t, tag) => {
      const name = String(tag)
      const cached = motionTags.get(name)
      if (cached) return cached
      const Comp = React.forwardRef(function MotionMock(props: Record<string, unknown>, ref: React.Ref<HTMLElement>) {
        const { children, initial, animate, exit, transition, whileTap, whileHover, variants, ...rest } = props
        return React.createElement(name, { ref, ...rest }, children as React.ReactNode)
      })
      motionTags.set(name, Comp)
      return Comp
    },
  }),
  AnimatePresence: ({ children }: { children?: React.ReactNode }) => children,
}))

// The WebGL background isn't under test; the gate's own nav stands in as a
// link that must stay reachable.
vi.mock('@/components/backgrounds/NotFoundPasswordBg', () => ({ default: () => null }))
vi.mock('@/components/nav/FloatingNav', () => ({
  default: () => React.createElement('nav', null, React.createElement('a', { href: '/' }, 'Home')),
}))

beforeAll(() => {
  // jsdom lacks ResizeObserver, which FloatingLabelInput measures its label with.
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver
  // jsdom lacks matchMedia, which Button reads the pointer type with.
  window.matchMedia = window.matchMedia || (() => ({
    matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {},
  })) as unknown as typeof window.matchMedia
})

afterEach(() => {
  cleanup()
  sessionStorage.clear()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('PasswordGate', () => {
  it('makes the page behind it inert while locked, and releases it once unlocked', async () => {
    // Regression: Tab could leave the gate and reach the case study behind it.
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ status: 200, json: async () => ({ success: true }) }))
    render(
      <main id="main-content">
        <PasswordGate />
        <a href="#overview">Behind the gate</a>
      </main>,
    )
    const behind = screen.getByRole('link', { name: 'Behind the gate' })
    expect(behind.inert).toBe(true)
    expect(screen.getByRole('link', { name: 'Home' }).inert).toBeFalsy()
    expect(document.getElementById('main-content')?.inert).toBeFalsy()

    vi.useFakeTimers()
    fireEvent.change(screen.getByLabelText('Got the password?'), { target: { value: 'secret' } })
    fireEvent.click(screen.getByRole('button', { name: 'Unlock case study' }))
    // The gate unlocks 800 ms after the password is accepted.
    await act(async () => { await vi.advanceTimersByTimeAsync(800) })

    expect(screen.queryByRole('heading', { name: "This one's locked." })).toBeNull()
    expect(behind.inert).toBe(false)
  })

  it('keeps the eye toggle’s name and reports its state with aria-pressed', () => {
    // Regression: the name switched to "Hide password" as well, so a screen
    // reader heard "Hide password, pressed".
    render(<PasswordGate />)
    fireEvent.click(screen.getByRole('button', { name: 'Show password', pressed: false }))
    expect(screen.getByRole('button', { name: 'Show password', pressed: true })).not.toBeNull()
    expect(screen.getByLabelText('Got the password?').getAttribute('type')).toBe('text')
  })
})
