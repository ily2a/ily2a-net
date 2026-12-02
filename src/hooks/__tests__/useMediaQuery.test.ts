// @vitest-environment jsdom
import React from 'react'
import { describe, it, expect, afterEach, vi } from 'vitest'
import { renderHook, act, cleanup } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { useMediaQuery } from '@/hooks/useMediaQuery'

// A controllable matchMedia: `set` flips the match and fires 'change'.
function mockMatchMedia(initial: boolean) {
  let matches = initial
  const listeners = new Set<() => void>()
  window.matchMedia = vi.fn((media: string) => ({
    get matches() { return matches },
    media,
    addEventListener: (_type: string, listener: () => void) => { listeners.add(listener) },
    removeEventListener: (_type: string, listener: () => void) => { listeners.delete(listener) },
  })) as unknown as typeof window.matchMedia
  return {
    listeners,
    set(next: boolean) { matches = next; listeners.forEach((listener) => listener()) },
  }
}

afterEach(() => { cleanup() })

describe('useMediaQuery', () => {
  it('reads the live match on a client mount', () => {
    mockMatchMedia(true)
    const { result } = renderHook(() => useMediaQuery('(test)'))
    expect(result.current).toBe(true)
  })

  it('follows change events and unsubscribes on unmount', () => {
    const mq = mockMatchMedia(false)
    const { result, unmount } = renderHook(() => useMediaQuery('(test)'))
    expect(result.current).toBe(false)
    act(() => mq.set(true))
    expect(result.current).toBe(true)
    unmount()
    expect(mq.listeners.size).toBe(0)
  })

  it('renders serverValue on the server, whatever the query', () => {
    mockMatchMedia(true)
    const Probe = ({ serverValue }: { serverValue?: boolean }) =>
      React.createElement('span', null, String(useMediaQuery('(test)', serverValue)))
    expect(renderToString(React.createElement(Probe))).toBe('<span>false</span>')
    expect(renderToString(React.createElement(Probe, { serverValue: true }))).toBe('<span>true</span>')
  })
})
