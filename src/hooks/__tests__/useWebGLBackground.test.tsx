// @vitest-environment jsdom
import { useRef } from 'react'
import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import SilentErrorBoundary from '@/components/errors/SilentErrorBoundary'
import { useWebGLBackground, type WebGLBackgroundContext } from '@/hooks/useWebGLBackground'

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

function Background({ setup }: { setup: () => WebGLBackgroundContext }) {
  const ref = useRef<HTMLDivElement>(null)
  useWebGLBackground(ref, setup)
  return <div ref={ref} />
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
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

  describe('on a machine too slow to animate', () => {
    // Mounts a background that turns too slow at its `slowAt`th frame, then
    // runs up to ten frames by hand.
    function run(slowAt: number) {
      const frames: FrameRequestCallback[] = []
      class Observer { observe() {} disconnect() {} }
      vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }))
      vi.stubGlobal('ResizeObserver', Observer)
      vi.stubGlobal('IntersectionObserver', Observer)
      vi.stubGlobal('requestAnimationFrame', (frame: FrameRequestCallback) => frames.push(frame))
      vi.stubGlobal('cancelAnimationFrame', (id: number) => { frames[id - 1] = () => {} })
      const renderStatic = vi.fn()
      const onPause = vi.fn()
      let drawn = 0
      const setup = () => ({
        canvas: document.createElement('canvas'),
        isContextLost: () => false,
        render: () => { drawn++ },
        renderStatic,
        resize() {},
        dispose() {},
        isTooSlow: () => drawn >= slowAt,
        onPause,
      })
      render(<Background setup={setup} />)
      for (let i = 0; i < 10; i++) frames[i]?.(i * 200)
      return { drawn, renderStatic, onPause }
    }

    it('never starts the loop when it is known from the start', () => {
      const { drawn, renderStatic } = run(0)
      expect(drawn).toBe(0)
      expect(renderStatic).toHaveBeenCalledOnce()
    })

    it('stops the loop for good on one still frame when it shows later', () => {
      const { drawn, renderStatic, onPause } = run(3)
      expect(drawn).toBe(3)
      expect(renderStatic).toHaveBeenCalledOnce()
      expect(onPause).toHaveBeenCalledOnce()
    })
  })
})
