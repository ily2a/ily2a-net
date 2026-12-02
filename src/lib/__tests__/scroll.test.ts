// Tests for the lib/scroll.ts identity-guard semantics. We mock motion/react
// so we can observe stop() calls and onComplete/onStop wiring without a DOM.
import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockAnimate = vi.fn()
vi.mock('motion/react', () => ({
  animate: (...args: unknown[]) => mockAnimate(...args),
}))

type ScrollModule = typeof import('../scroll')
let scrollMod: ScrollModule

beforeEach(async () => {
  mockAnimate.mockReset()
  vi.resetModules()
  // Stub the global window.scrollTo / window.scrollY for the prefers-reduced path.
  globalThis.window = {
    scrollY: 0,
    scrollTo: vi.fn(),
    getComputedStyle: () => ({ scrollMarginTop: '0px' }),
  } as unknown as Window & typeof globalThis
  scrollMod = await import('../scroll')
})

interface MockControls {
  stop: ReturnType<typeof vi.fn>
  opts?: { onComplete: () => void; onStop: () => void }
}

function makeControls(): MockControls {
  return { stop: vi.fn() }
}

describe('scrollToY', () => {
  it('skips animate() and jumps directly when prefersReduced is true', () => {
    scrollMod.scrollToY(500, true)
    expect(mockAnimate).not.toHaveBeenCalled()
    expect(window.scrollTo).toHaveBeenCalledWith(0, 500)
  })

  it('stops the previous controller before starting a new animation', () => {
    const first = makeControls()
    const second = makeControls()
    mockAnimate.mockReturnValueOnce(first).mockReturnValueOnce(second)

    scrollMod.scrollToY(100, false)
    scrollMod.scrollToY(200, false)

    expect(first.stop).toHaveBeenCalledTimes(1)
    expect(second.stop).not.toHaveBeenCalled()
  })

  it('onComplete only nulls `current` when current still equals the issuing controller', () => {
    const first = makeControls()
    const second = makeControls()
    mockAnimate
      .mockImplementationOnce((_a: unknown, _b: unknown, opts: MockControls['opts']) => { first.opts = opts; return first })
      .mockImplementationOnce((_a: unknown, _b: unknown, opts: MockControls['opts']) => { second.opts = opts; return second })

    scrollMod.scrollToY(100, false)
    scrollMod.scrollToY(200, false)
    // first's onComplete fires after second has already taken over — must NOT
    // reset `current`, otherwise an in-flight scroll would lose its handle.
    first.opts?.onComplete()
    // `current` is still second, so the next scroll stops it. Without the
    // guard, `current` would be null here and second would keep running.
    mockAnimate.mockImplementationOnce(() => makeControls())
    scrollMod.scrollToY(300, false)
    expect(second.stop).toHaveBeenCalledTimes(1)
  })

  it('onStop only nulls `current` when current still equals the issuing controller', () => {
    const first = makeControls()
    const second = makeControls()
    mockAnimate
      .mockImplementationOnce((_a: unknown, _b: unknown, opts: MockControls['opts']) => { first.opts = opts; return first })
      .mockImplementationOnce((_a: unknown, _b: unknown, opts: MockControls['opts']) => { second.opts = opts; return second })

    scrollMod.scrollToY(100, false)
    scrollMod.scrollToY(200, false)
    // first's stop() (called by the second scroll) fires its onStop late.
    first.opts?.onStop()
    mockAnimate.mockImplementationOnce(() => makeControls())
    scrollMod.scrollToY(300, false)
    expect(second.stop).toHaveBeenCalledTimes(1)
  })

  it('a finished scroll clears `current`, so the next one has nothing to stop', () => {
    const first = makeControls()
    mockAnimate
      .mockImplementationOnce((_a: unknown, _b: unknown, opts: MockControls['opts']) => { first.opts = opts; return first })
      .mockImplementationOnce(() => makeControls())

    scrollMod.scrollToY(100, false)
    first.opts?.onComplete()
    scrollMod.scrollToY(200, false)
    expect(first.stop).not.toHaveBeenCalled()
  })

})

describe('scrollToElement', () => {
  it('does nothing when element is falsy', () => {
    scrollMod.scrollToElement(null, false)
    expect(mockAnimate).not.toHaveBeenCalled()
    expect(window.scrollTo).not.toHaveBeenCalled()
  })

  it('computes target y from element rect + window scroll', () => {
    const controls = makeControls()
    mockAnimate.mockReturnValueOnce(controls)
    window.scrollY = 50
    const el = { getBoundingClientRect: () => ({ top: 200 }) } as unknown as Element
    scrollMod.scrollToElement(el, false)
    // animate() called with from=50, to=200+50=250
    expect(mockAnimate).toHaveBeenCalledWith(50, 250, expect.any(Object))
  })

  it("stops short by the target's scroll-margin-top, like a native #hash jump", () => {
    mockAnimate.mockReturnValueOnce(makeControls())
    window.scrollY = 50
    window.getComputedStyle = (() => ({ scrollMarginTop: '40px' })) as unknown as typeof window.getComputedStyle
    const el = { getBoundingClientRect: () => ({ top: 200 }) } as unknown as Element
    scrollMod.scrollToElement(el, false)
    expect(mockAnimate).toHaveBeenCalledWith(50, 210, expect.any(Object))
  })
})
