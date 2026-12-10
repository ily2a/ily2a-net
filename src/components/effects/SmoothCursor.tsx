'use client'

import { useEffect, useRef, useState } from 'react'
import { m, useSpring, AnimatePresence } from 'motion/react'
import { usePathname } from 'next/navigation'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'
import { BLUR_CLEAR, BLUR_SOFT, CURSOR_LABEL_SCALE, CURSOR_PRESS_SCALE, SPRING_CURSOR, SPRING_SNAP } from '@/constants/animations'
import { FINE_POINTER_QUERY, RADII } from '@/constants/tokens'
import { isStudioPath } from '@/lib/studio'
import { GLASS_BAR } from '@/components/effects/Glass'

// Any element can opt into the expanded cursor label by declaring
// data-cursor-label="…" — an explicit contract instead of reaching into a
// component's CSS class. ProjectCard sets data-cursor-label="View project".
const CURSOR_TARGET  = '[data-cursor-label]'
// How long pointermoves must pause before checking whether the pointer went into an iframe.
const IFRAME_IDLE_MS = 80

export default function SmoothCursor() {
  const prefersReduced = usePrefersReducedMotion()
  const finePointer    = useMediaQuery(FINE_POINTER_QUERY)
  const pathname       = usePathname()
  // On for pointer-capable desktops only, and not in the embedded Studio:
  // it's a tool with its own cursors.
  const isEnabled      = finePointer && !prefersReduced && !isStudioPath(pathname)
  const [isVisible,  setIsVisible]  = useState(false)
  const [isHovering, setIsHovering] = useState(false)
  const [hoverLabel, setHoverLabel] = useState('')
  const [isClicking, setIsClicking] = useState(false)
  const lastPoint    = useRef<{ x: number; y: number } | null>(null) // last pointer position, for re-checking hover on scroll
  const scrollRaf    = useRef(0)
  const hasShown     = useRef(false)
  const idleTimer    = useRef(0)                                        // fires when pointermoves stop, to detect entering an iframe

  const cursorX = useSpring(0, SPRING_CURSOR)
  const cursorY = useSpring(0, SPRING_CURSOR)

  // Effect intentionally re-subscribes only on isEnabled; the
  // listeners read live state through refs. See the eslint-disable on the deps below.
  // react-doctor-disable-next-line react-doctor/exhaustive-deps
  useEffect(() => {
    if (!isEnabled) return

    // Set hover state from whatever element is (or isn't) a cursor target.
    const setHoverFromTarget = (el: HTMLElement | null) => {
      const label = el?.dataset.cursorLabel ?? ''
      setIsHovering(prev => prev === !!el  ? prev : !!el)
      setHoverLabel(prev => prev === label ? prev : label)
    }

    // Fade out until the next pointermove on this page.
    const hide = () => {
      hasShown.current = false
      setIsVisible(false)
    }

    // Over an iframe (the Cal.com booking embed, Figma prototypes) the iframe
    // shows its own cursor and this page gets no more pointer events, so ours
    // would freeze at the iframe's edge. Chrome fires no mouseover/pointerover
    // on the way in either, so detect it instead: once moves stop, look a little
    // further along the last direction of travel, about one more step's worth.
    // If that's an iframe, the pointer went into it. A pointer that just stopped
    // near the edge is more than a step away from it, so it stays.
    const checkEnteredIframe = (x: number, y: number, dx: number, dy: number) => {
      const len = Math.hypot(dx, dy)
      if (!len) return
      const reach = len * 1.5 + 2
      if (document.elementFromPoint(x + (dx / len) * reach, y + (dy / len) * reach) instanceof HTMLIFrameElement) hide()
    }

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      const { clientX, clientY } = e
      const prev = lastPoint.current
      lastPoint.current = { x: clientX, y: clientY }
      window.clearTimeout(idleTimer.current)
      if (prev) {
        const dx = clientX - prev.x, dy = clientY - prev.y
        idleTimer.current = window.setTimeout(() => checkEnteredIframe(clientX, clientY, dx, dy), IFRAME_IDLE_MS)
      }
      // Drive springs directly — RAF batching added a frame of lag and could
      // drop intermediate positions within the same frame.
      if (!hasShown.current) {
        // (Re)appearing: jump straight to the pointer instead of springing in
        // from wherever the cursor was last seen (e.g. an iframe's edge).
        cursorX.jump(clientX)
        cursorY.jump(clientY)
        hasShown.current = true
        setIsVisible(true)
      } else {
        cursorX.set(clientX)
        cursorY.set(clientY)
      }
    }

    const onMouseOver = (e: MouseEvent) =>
      setHoverFromTarget(e.target instanceof Element ? (e.target.closest(CURSOR_TARGET) as HTMLElement | null) : null)
    // Pointer left the browser window.
    const onMouseOut = (e: MouseEvent) => { if (!e.relatedTarget) hide() }

    // Scrolling moves content under a stationary cursor without firing mouseover,
    // so the hover label would otherwise stay stuck after a card scrolls away.
    // Re-check what's under the last known pointer position. RAF-throttled because
    // elementFromPoint forces a layout read.
    const onScroll = () => {
      if (scrollRaf.current || !lastPoint.current) return
      scrollRaf.current = requestAnimationFrame(() => {
        scrollRaf.current = 0
        const pt = lastPoint.current
        if (!pt) return
        const target = document.elementFromPoint(pt.x, pt.y)?.closest(CURSOR_TARGET)
        setHoverFromTarget((target as HTMLElement | null) ?? null)
      })
    }

    const onMouseDown = () => setIsClicking(true)
    const onMouseUp   = () => setIsClicking(false)
    const onBlur      = () => setIsClicking(false)

    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('mouseover',   onMouseOver)
    window.addEventListener('mouseout',    onMouseOut)
    window.addEventListener('scroll',      onScroll, { passive: true })
    window.addEventListener('mousedown',   onMouseDown)
    window.addEventListener('mouseup',     onMouseUp)
    window.addEventListener('blur',        onBlur)

    return () => {
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('mouseover',   onMouseOver)
      window.removeEventListener('mouseout',    onMouseOut)
      window.removeEventListener('scroll',      onScroll)
      window.removeEventListener('mousedown',   onMouseDown)
      window.removeEventListener('mouseup',     onMouseUp)
      window.removeEventListener('blur',        onBlur)
      if (scrollRaf.current) cancelAnimationFrame(scrollRaf.current)
      window.clearTimeout(idleTimer.current)
      // Switched off (mouse gone, Studio opened): start hidden if it comes
      // back, since the old position is stale until the next pointermove.
      hide()
    }
  // cursorX/cursorY are stable spring objects — excluding them from deps is intentional
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEnabled]) // react-doctor-disable-line react-doctor/exhaustive-deps

  useEffect(() => {
    if (!isEnabled) return
    document.body.classList.add('smooth-cursor-active')
    return () => document.body.classList.remove('smooth-cursor-active')
  }, [isEnabled])

  if (!isEnabled) return null

  return (
    <m.div
      className="fixed top-0 left-0 z-cursor pointer-events-none"
      style={{ x: cursorX, y: cursorY }}
      animate={{ opacity: isVisible ? 1 : 0 }}
      transition={SPRING_SNAP}
    >
      {/* Centering lives on its own element: the spring drives the outer
          element's transform (composited translate3d, off the main thread),
          so the -50% offset can't share that transform. */}
      <div className="-translate-x-1/2 -translate-y-1/2">
        <m.div
          className={`flex items-center justify-center overflow-hidden bg-cursor border border-cursor-border ${GLASS_BAR}`}
          animate={{
            width:        isHovering ? 120 : 16,
            height:       isHovering ? 36  : 16,
            scale:        isClicking ? CURSOR_PRESS_SCALE : 1,
            borderRadius: isHovering ? RADII.CHIP : RADII.FULL,
          }}
          transition={SPRING_SNAP}
        >
          <AnimatePresence>
            {isHovering && (
              <m.span
                className="text-cursor text-text-primary pointer-events-none select-none"
                initial={{ opacity: 0, scale: CURSOR_LABEL_SCALE, filter: BLUR_SOFT }}
                animate={{ opacity: 1, scale: 1,   filter: BLUR_CLEAR }}
                exit={{    opacity: 0, scale: CURSOR_LABEL_SCALE, filter: BLUR_SOFT }}
                transition={SPRING_SNAP}
              >
                {hoverLabel}
              </m.span>
            )}
          </AnimatePresence>
        </m.div>
      </div>
    </m.div>
  )
}
