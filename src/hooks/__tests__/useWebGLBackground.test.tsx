// @vitest-environment jsdom
import { useRef } from 'react'
import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import SilentErrorBoundary from '@/components/errors/SilentErrorBoundary'
import { useWebGLBackground } from '@/hooks/useWebGLBackground'

// What ogl's Renderer throws when the browser gives it no WebGL context.
function setupWithoutWebGL(): never {
  throw new TypeError("Cannot set properties of null (setting 'renderer')")
}

function Section() {
  const ref = useRef<HTMLDivElement>(null)
  useWebGLBackground(ref, setupWithoutWebGL)
  return (
    <section>
      <div ref={ref} />
      <button type="button">Book a call</button>
    </section>
  )
}

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('useWebGLBackground', () => {
  it('keeps the section when setup throws (no WebGL)', () => {
    window.matchMedia = vi.fn(() => ({
      matches: false,
      addEventListener: () => {},
      removeEventListener: () => {},
    })) as unknown as typeof window.matchMedia
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})

    render(<SilentErrorBoundary><Section /></SilentErrorBoundary>)

    expect(screen.getByRole('button', { name: 'Book a call' })).toBeTruthy()
    expect(warn).toHaveBeenCalledOnce()
    // The boundary logs with console.error when it trips.
    expect(error).not.toHaveBeenCalled()
  })
})
