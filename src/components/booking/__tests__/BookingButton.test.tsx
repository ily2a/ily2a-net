// @vitest-environment jsdom
import React from 'react'
import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest'
import { render, screen, cleanup, fireEvent, act, waitFor } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import BookingButton from '@/components/booking/BookingButton'
import { CAL_BOOKING_URL } from '@/constants/site'

// Strip Motion: m.* -> the underlying tag. AnimatePresence keeps the last
// child while `open` is false, which is the exit window where a reused iframe
// would skip onLoad. The app uses LazyMotion's `m` from 'motion/react'.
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
  AnimatePresence: ({ children }: { children?: React.ReactNode }) => {
    const previous = React.useRef<React.ReactNode>(null)
    if (children) previous.current = children
    return children || previous.current
  },
}))

beforeAll(() => {
  // useWindowWidth snapshots window.innerWidth (1024 in jsdom — the tablet
  // band, below LG — so the iframe's height attribute is the live iframeHeight).
  // Re-publish it through the hook's resize listener in case the snapshot was
  // taken before this stub. jsdom does not implement requestAnimationFrame
  // unless pretendToBeVisual is set; handleOpen calls it after the state
  // updates this test observes, so a no-op keeps open/close synchronous.
  Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: 1024 })
  window.dispatchEvent(new Event('resize'))
  window.requestAnimationFrame = () => 0
  window.cancelAnimationFrame = () => {}
  window.matchMedia = window.matchMedia || (() => ({
    matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {},
  })) as unknown as typeof window.matchMedia
})

afterEach(() => { cleanup() })

const bookButton = () => screen.getByRole('link', { name: 'Book a call' })

describe('BookingButton', () => {
  it('server-renders a real link to the booking page', () => {
    const html = renderToString(React.createElement(BookingButton))
    expect(html).toContain(`href="${CAL_BOOKING_URL}"`)
    expect(html).toContain('aria-haspopup="dialog"')
  })

  it('leaves modified clicks to the browser and keeps the dialog closed', () => {
    render(React.createElement(BookingButton))
    // Runs after React's root listener: records whether BookingButton
    // cancelled the click, then cancels it so jsdom doesn't try to navigate.
    let cancelled: boolean | null = null
    const record = (e: Event) => { cancelled = e.defaultPrevented; e.preventDefault() }
    document.addEventListener('click', record)
    fireEvent.click(bookButton(), { metaKey: true })
    document.removeEventListener('click', record)
    expect(cancelled).toBe(false)
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('omits the dialog portal from the server render', () => {
    // useSyncExternalStore's server snapshot is false, so createPortal never
    // runs during SSR and the Cal.com dialog is absent from the HTML.
    const html = renderToString(React.createElement(BookingButton))
    expect(html).not.toContain('role="dialog"')
  })

  it('mounts the booking dialog on the client after the trigger is clicked', () => {
    render(React.createElement(BookingButton))
    fireEvent.click(bookButton())

    const dialog = screen.getByRole('dialog', { name: 'Book a call with Ily Ameur' })
    expect(document.body.contains(dialog)).toBe(true)
  })

  it('resets the iframe error, loading state, and height each time the dialog opens', async () => {
    // The 15s load timeout is the only way into the failure UI (React wires
    // no error listener on iframes), so that's what the reset must clear.
    vi.useFakeTimers()
    try {
      render(React.createElement(BookingButton))
      fireEvent.click(bookButton())

      await act(async () => {
        await vi.advanceTimersByTimeAsync(15_000)
      })
      expect(screen.getByRole('alert').textContent).toContain("The calendar couldn't load.")

      fireEvent.click(screen.getByRole('button', { name: 'Close' }))
      fireEvent.click(bookButton())

      expect(screen.queryByRole('alert')).toBeNull()
      expect(screen.queryByText("The calendar couldn't load.")).toBeNull()
      expect(screen.getByTitle('Book a call with Ily Ameur').getAttribute('height')).toBe('600')
      // The spinner comes back once the calendar has taken a moment again.
      await act(async () => { await vi.advanceTimersByTimeAsync(300) })
      expect(screen.getByRole('status', { name: 'Loading calendar' })).not.toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })

  it('remounts the iframe when the dialog is reopened during the exit window', async () => {
    render(React.createElement(BookingButton))
    fireEvent.click(bookButton())
    const first = screen.getByTitle('Book a call with Ily Ameur')
    fireEvent.load(first)
    expect(screen.queryByRole('status', { name: 'Loading calendar' })).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    fireEvent.click(bookButton())

    const second = screen.getByTitle('Book a call with Ily Ameur')
    expect(second).not.toBe(first)
    expect(first.isConnected).toBe(false)
    expect(await screen.findByRole('status', { name: 'Loading calendar' })).not.toBeNull()
  })

  it('shows the spinner only once the calendar has taken a moment, then long enough to be seen', async () => {
    vi.useFakeTimers()
    try {
      render(React.createElement(BookingButton))
      fireEvent.click(bookButton())
      expect(screen.queryByRole('status', { name: 'Loading calendar' })).toBeNull()
      await act(async () => { await vi.advanceTimersByTimeAsync(300) })
      expect(screen.getByRole('status', { name: 'Loading calendar' })).not.toBeNull()

      // Loaded 100ms after it showed: it stays until it has been up 500ms.
      await act(async () => { await vi.advanceTimersByTimeAsync(100) })
      fireEvent.load(screen.getByTitle('Book a call with Ily Ameur'))
      await act(async () => { await vi.advanceTimersByTimeAsync(300) })
      expect(screen.getByRole('status', { name: 'Loading calendar' })).not.toBeNull()
      await act(async () => { await vi.advanceTimersByTimeAsync(100) })
      expect(screen.queryByRole('status', { name: 'Loading calendar' })).toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })

  it('closes and resizes from Cal.com fullType messages, and ignores a foreign origin', async () => {
    const main = document.createElement('div')
    main.id = 'main-content'
    document.body.appendChild(main)
    try {
      render(React.createElement(BookingButton))
      fireEvent.click(bookButton())
      expect(main.inert).toBe(true)

      const iframe = screen.getByTitle('Book a call with Ily Ameur') as HTMLIFrameElement
      const view = iframe.ownerDocument.defaultView!
      const source = iframe.contentWindow
      expect(source).not.toBeNull()
      const post = (data: unknown, origin: string) => {
        view.dispatchEvent(new view.MessageEvent('message', { data, origin, source }))
      }

      act(() => { post({ fullType: 'CAL::__closeIframe' }, 'https://evil.example') })
      expect(main.inert).toBe(true)

      act(() => {
        post(
          { fullType: 'CAL::__dimensionChanged', data: { iframeHeight: 800 } },
          'https://app.cal.com',
        )
      })
      await waitFor(() => {
        expect(screen.getByTitle('Book a call with Ily Ameur').getAttribute('height')).toBe('760')
      })

      act(() => { post({ type: 'cal:close' }, 'https://cal.com') })
      await waitFor(() => { expect(main.inert).toBe(false) })
    } finally {
      main.remove()
    }
  })

  it('makes everything outside the dialog inert from its first frame, and gives focus back to the trigger on close', () => {
    // jsdom ignores inert, but a browser ignores focus() on an inert element.
    // Emulate that, so focus going back before the page is released fails here
    // as it did in the browser.
    const focus = HTMLElement.prototype.focus
    const focusSpy = vi.spyOn(HTMLElement.prototype, 'focus').mockImplementation(function (this: HTMLElement, options?: FocusOptions) {
      for (let node: HTMLElement | null = this; node; node = node.parentElement) if (node.inert) return
      focus.call(this, options)
    })
    const skipLink = document.body.appendChild(document.createElement('a'))
    const main = document.body.appendChild(document.createElement('main'))
    try {
      render(React.createElement(BookingButton), { container: main.appendChild(document.createElement('div')) })
      const trigger = bookButton()
      trigger.focus()
      fireEvent.click(trigger)
      // The calendar hasn't loaded (its spinner waits a moment), and the page
      // behind is already out of reach.
      expect(screen.queryByRole('status', { name: 'Loading calendar' })).toBeNull()
      expect(main.inert).toBe(true)
      expect(skipLink.inert).toBe(true)
      expect(screen.getByRole('dialog').inert).toBeFalsy()

      screen.getByRole('button', { name: 'Close' }).focus()
      fireEvent.keyDown(document, { key: 'Escape' })
      expect(main.inert).toBe(false)
      expect(skipLink.inert).toBe(false)
      expect(document.activeElement).toBe(trigger)
    } finally {
      focusSpy.mockRestore()
      skipLink.remove()
      main.remove()
    }
  })

  it('leaves Tab to the browser once the calendar loads, so the keyboard can reach it', () => {
    // Regression: the trap's list left out the iframe, so after load Tab
    // bounced back to the close button and the calendar was out of reach.
    render(React.createElement(BookingButton))
    fireEvent.click(bookButton())
    fireEvent.load(screen.getByTitle('Book a call with Ily Ameur'))
    const close = screen.getByRole('button', { name: 'Close' })
    close.focus()
    // fireEvent returns false when a listener cancels the key's default action.
    expect(fireEvent.keyDown(close, { key: 'Tab' })).toBe(true)
  })
})
