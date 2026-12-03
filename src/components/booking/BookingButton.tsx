'use client'

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type MouseEvent } from 'react'
import { createPortal } from 'react-dom'
import { m } from 'motion/react'
import BookingDialog from '@/components/booking/BookingDialog'
import { useWindowWidth } from '@/hooks/useWindowWidth'
import { isCalCloseAction, readCalEmbedMessage } from '@/lib/cal-embed-message'
import { pushModalOpen, popModalOpen } from '@/lib/modal-store'
import { SPRING_SNAP, SPRING_ENTRANCE, HERO_BUTTON_DELAY, HOVER_LIFT, INSTANT } from '@/constants/animations'
import { BREAKPOINTS } from '@/constants/tokens'
import { CAL_BOOKING_URL } from '@/constants/site'

function releaseScrollLock() {
  // No-op when no lock is active — guards against an errant window.scrollTo(0, 0)
  // if called without a saved position (e.g. the lock was already released).
  if (document.body.dataset.scrollY === undefined) return
  const scrollY = parseInt(document.body.dataset.scrollY, 10)
  document.body.style.position = ''
  document.body.style.top      = ''
  document.body.style.width    = ''
  delete document.body.dataset.scrollY
  window.scrollTo(0, Number.isNaN(scrollY) ? 0 : scrollY)
}

// Iframe is considered failed if it hasn't fired onLoad within this window.
const IFRAME_LOAD_TIMEOUT_MS = 15_000

// Portal gate. The client snapshot is true and the server snapshot is false.
// The value never changes after hydration, so the subscription is a no-op.
// A false server snapshot keeps createPortal off the server render.
const subscribeMounted = () => () => {}
const getMountedSnapshot = () => true
const getMountedServerSnapshot = () => false

export default function BookingButton({ static: isStatic = false, className = '' }: { static?: boolean; className?: string }) {
  const [open, setOpen]               = useState(false)
  const mounted = useSyncExternalStore(subscribeMounted, getMountedSnapshot, getMountedServerSnapshot)
  const [iframeKey, setIframeKey]     = useState(0)
  const [iframeLoaded, setIframeLoaded] = useState(false)
  const [iframeError, setIframeError]   = useState(false)
  const [iframeHeight, setIframeHeight] = useState(600)

  const width          = useWindowWidth()
  const isMobile       = width > 0 && width < BREAKPOINTS.MD
  const isTablet       = width >= BREAKPOINTS.MD && width < BREAKPOINTS.LG
  const isNarrowLayout = isMobile || isTablet

  // The dialog is a plain iframe of the Cal.com booking page, so there is no
  // Cal.com SDK here: its cal('ui', …) config only reaches iframes the SDK
  // creates itself. The page's theme and brand colour come from the Cal.com
  // account settings.
  const closeButtonRef  = useRef<HTMLButtonElement>(null)
  const frameRef        = useRef<HTMLDivElement>(null)    // modal content container for focus trap
  const iframeRef       = useRef<HTMLIFrameElement>(null) // iframe element — used to validate postMessage source
  const triggerRef      = useRef<HTMLElement | null>(null) // element that opened the modal — restored on close
  const focusableRef    = useRef<HTMLElement[]>([])       // cached focusable elements — queried once on open
  const isOpeningRef    = useRef(false)                   // synchronous open guard — blocks double-click before state settles
  // Tracks whether this component currently contributes to the global modal
  // counter (modal-store's pushModalOpen/popModalOpen). Set sync in
  // handleOpen, cleared in handleClose.
  // Cleanup pops via this flag — not via dataset.scrollY — because the body-
  // style mutation runs in rAF, and an unmount between push and rAF would
  // otherwise leak the count permanently.
  const modalCounterRef = useRef(false)
  // Stores the open-rAF handle so unmount can cancel a pending body-style
  // mutation that hasn't fired yet.
  const openRafRef      = useRef<number | null>(null)

  // If the iframe doesn't load within the timeout, surface an error UI so the
  // spinner doesn't hang indefinitely on flaky networks or Cal.com outages.
  useEffect(() => {
    if (!open || iframeLoaded || iframeError) return
    const t = setTimeout(() => setIframeError(true), IFRAME_LOAD_TIMEOUT_MS)
    return () => clearTimeout(t)
  }, [open, iframeLoaded, iframeError])

  // Prevent AT and keyboard from reaching background content while modal is open.
  // aria-modal alone has inconsistent support in NVDA+Chrome and older JAWS.
  useEffect(() => {
    const main = document.getElementById('main-content')
    if (!main) return
    main.inert = open
    return () => { main.inert = false }
  }, [open])

  // Build focus trap element list after iframe signals load — single source of truth.
  // Excludes iframes: Cal.com is sandboxed so Tab cannot cycle within it (dead Tab stops).
  useEffect(() => {
    if (!open || !iframeLoaded || !frameRef.current) return
    focusableRef.current = Array.from(
      frameRef.current.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      )
    )
  }, [open, iframeLoaded])

  const handleClose = useCallback(() => {
    // Cancel a pending open-rAF so it can't apply the body lock after we've closed
    // (open-then-immediately-close within one frame).
    if (openRafRef.current !== null) {
      cancelAnimationFrame(openRafRef.current)
      openRafRef.current = null
    }
    releaseScrollLock()
    if (modalCounterRef.current) {
      popModalOpen()
      modalCounterRef.current = false
    }
    setOpen(false)
    isOpeningRef.current = false
    triggerRef.current?.focus({ preventScroll: true })
    triggerRef.current = null
  }, [])

  // Focus management + focus trap + Escape handler when modal is open.
  // Deps are intentional (handleClose is stable; listeners read live state).
  // react-doctor-disable-next-line react-doctor/exhaustive-deps
  useEffect(() => {
    if (!open) { focusableRef.current = []; return }

    // rAF: element is in DOM immediately after AnimatePresence mounts it
    const raf = requestAnimationFrame(() => {
      closeButtonRef.current?.focus()
    })

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { handleClose(); return }

      // Focus trap — cycle within modal
      if (e.key === 'Tab' && focusableRef.current.length) {
        const first = focusableRef.current[0]
        const last  = focusableRef.current[focusableRef.current.length - 1]
        if (e.shiftKey) {
          if (document.activeElement === first) { e.preventDefault(); last?.focus() }
        } else {
          if (document.activeElement === last)  { e.preventDefault(); first?.focus() }
        }
      }
    }

    // Cal.com fires a postMessage when the user closes or finishes booking;
    // this restores focus to the trigger even when Escape is pressed inside
    // the iframe (where the keydown listener can't reach).
    const handleCalMessage = (e: MessageEvent) => {
      if (e.origin !== 'https://cal.com' && e.origin !== 'https://app.cal.com') return
      // Validate source identity — origin alone allows any nested iframe on
      // the page from cal.com to spoof events at this listener. Reject if
      // the ref is null too: when iframeError tears the iframe out of the
      // DOM, the listener stays attached for one more render, and a null ref
      // must not silently pass (would let any cal.com-origin frame trigger
      // close/dimension-change at this handler).
      if (!iframeRef.current || e.source !== iframeRef.current.contentWindow) return
      const { action, height } = readCalEmbedMessage(e.data)
      if (isCalCloseAction(action)) {
        handleClose()
      }
      // Desktop uses a fixed-height iframe; only narrow layouts read iframeHeight,
      // so skip the state update (and re-render) when it wouldn't be used.
      if (isNarrowLayout && action === '__dimensionChanged' && height !== null) {
        // Floor raised to 400 — Cal.com fires transient near-zero heights during
        // reflow; clamping to 200 would collapse the iframe with no recovery affordance.
        setIframeHeight(Math.min(3000, Math.max(400, height - 40)))
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    window.addEventListener('message', handleCalMessage)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('message', handleCalMessage)
      cancelAnimationFrame(raf)
    }
  }, [open, handleClose, isNarrowLayout])

  // Unmount-only safety net. Runs ONLY when the component leaves the tree — never
  // on an `open`/`isNarrowLayout` effect re-run. A resize across the LG breakpoint
  // while the modal is open must NOT release the scroll lock or pop the modal
  // counter (that would unlock the page behind the open dialog and resume the
  // background WebGL). The two conditions are independent: a sync push +
  // unmount-before-rAF leaves modalCounterRef true while dataset.scrollY is undefined.
  useEffect(() => {
    return () => {
      if (openRafRef.current !== null) {
        cancelAnimationFrame(openRafRef.current)
        openRafRef.current = null
      }
      releaseScrollLock()
      if (modalCounterRef.current) {
        popModalOpen()
        modalCounterRef.current = false
      }
    }
  }, [])

  const handleOpen = () => {
    if (open || isOpeningRef.current) return
    isOpeningRef.current = true
    triggerRef.current = document.activeElement as HTMLElement | null
    // Capture scroll position synchronously (need it before React re-renders
    // and the body style change moves the page), but defer the actual layout
    // mutation to RAF so the spinner can paint first.
    const scrollY = window.scrollY
    modalCounterRef.current = true
    pushModalOpen()
    setOpen(true)
    // New key remounts the iframe. Clearing loaded/error on the same node
    // skips onLoad (it already fired) and the 15s timeout then shows a false
    // "couldn't load" if the dialog is reopened during its exit animation.
    setIframeKey((key) => key + 1)
    setIframeLoaded(false)
    setIframeError(false)
    setIframeHeight(600)
    openRafRef.current = requestAnimationFrame(() => {
      openRafRef.current = null
      document.body.dataset.scrollY = String(scrollY)
      document.body.style.position  = 'fixed'
      document.body.style.top       = `-${scrollY}px`
      document.body.style.width     = '100%'
    })
  }

  // Modified clicks (new tab or window) stay the browser's, as with next/link.
  const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
    e.preventDefault()
    handleOpen()
  }

  return (
    <>
      {/* A real link to the booking page: it's in the HTML for crawlers,
          agents and no-JS visitors, and Cmd/Ctrl/Shift/middle-click open
          Cal.com in a new tab. A plain click opens the dialog instead. */}
      <m.a
        href={CAL_BOOKING_URL}
        aria-haspopup="dialog"
        initial={isStatic ? false : { opacity: 0, scale: 0.5 }}
        animate={{
          opacity: 1,
          scale: 1,
          boxShadow: 'var(--shadow-cta-glow)',
        }}
        whileHover={{
          ...HOVER_LIFT,
          // Instant in and out (hover restraint, design.md). `out: true` makes
          // mouse-out use it too, not the delayed entrance spring below.
          transition: { ...INSTANT, out: true },
        }}
        whileTap={{
          y: 0,
          boxShadow: 'var(--shadow-cta-pressed)',
          // Press and release both snap.
          transition: { ...SPRING_SNAP, out: true },
        }}
        // Entrance only: gestures return through their own `out` transitions.
        transition={{ ...SPRING_ENTRANCE, delay: isStatic ? 0 : HERO_BUTTON_DELAY }}
        onClick={handleClick}
        aria-label="Book a call"
        className={`inline-flex items-center justify-center h-11 px-4 rounded-pill bg-linear-to-b from-amethyst-100 to-amethyst-400 text-amethyst-950 ${className}`}
      >
        <span className="btn-label">Book a call</span>
      </m.a>

      {mounted && createPortal(
        <BookingDialog
          open={open}
          onClose={handleClose}
          isMobile={isMobile}
          isNarrowLayout={isNarrowLayout}
          frameRef={frameRef}
          closeButtonRef={closeButtonRef}
          iframeRef={iframeRef}
          iframeKey={iframeKey}
          iframeLoaded={iframeLoaded}
          iframeError={iframeError}
          iframeHeight={iframeHeight}
          onIframeLoad={() => setIframeLoaded(true)}
        />,
        document.body,
      )}
    </>
  )
}
