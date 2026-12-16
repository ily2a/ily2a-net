'use client'

import { useEffect, type RefObject } from 'react'
import { subscribeToModalOpen, getModalOpen } from '@/lib/modal-store'
import { REDUCED_MOTION_QUERY } from '@/constants/tokens'

// The IntersectionObserver's rootMargin below. The synchronous mount-time
// visibility guess uses it too, so both agree on what counts as on-screen.
const ROOT_MARGIN_PX = 200

// The contract a background's setup(container) must return. It builds its own
// renderer / program / mesh (and adds any component-specific listeners).
export interface WebGLBackgroundContext {
  // <canvas> element — context-loss listeners attach here.
  canvas: HTMLCanvasElement
  isContextLost: () => boolean
  // Draw one animated frame; t = requestAnimationFrame timestamp (ms).
  render: (t: number) => void
  // Draw one still frame (reduced motion, or isTooSlow).
  renderStatic: () => void
  // Handle a container resize.
  resize: () => void
  // Tear down GL state and remove the canvas.
  dispose: () => void
  // Optional — cap the loop's frame rate. Ambient backgrounds gain nothing from
  // 120/144 Hz: 60. A pointer-driven one takes 90, which (with the loop's 10%
  // slack) draws every other frame at 120 and 144 Hz and all of them at 60 Hz;
  // 60 there would give 48 fps at 144 Hz.
  maxFps?: number
  // Optional — this machine can't keep up. Asked before the loop starts and
  // after each frame; once true, the loop stops and the still frame is drawn,
  // as under reduced motion.
  isTooSlow?: () => boolean
  // Optional — the loop stopped: the time until the next render isn't a frame.
  onPause?: () => void
}

type WebGLBackgroundSetup = (container: HTMLElement) => WebGLBackgroundContext

// Shared lifecycle for the WebGL backgrounds. Owns the parts that were
// duplicated (and drifting) across SceneBackground (HeroDoor, BlackHole) /
// ContactBg / TestimonialsVeil:
//   - pause the RAF loop when the container is scrolled off-screen
//     (IntersectionObserver), when the tab is hidden (visibilitychange), or when
//     a blocking modal covers the canvas (modal store — IntersectionObserver
//     does not fire for occluded-but-on-screen elements);
//   - respect reduced motion: render one static frame, never start the loop,
//     and react if the OS setting is toggled mid-session;
//   - hold that same still frame when the background says the machine is too
//     slow to animate it (isTooSlow);
//   - cap wasted work: don't start the loop for a background that mounts
//     off-screen (guessed synchronously from the rect, refined by the observer);
//   - stop the loop cleanly on GL context loss and rebuild on restore;
//   - leave the background empty when setup() throws (no WebGL), so the error
//     never reaches an error boundary and takes the section or page with it.
//
// Mount-only: setup runs once (and again after a GL context restore). Every
// background reads its props once at setup, since each caller passes constants.
export function useWebGLBackground(
  containerRef: RefObject<HTMLElement | null>,
  setup: WebGLBackgroundSetup,
): void {
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let ctx: WebGLBackgroundContext | null = null
    let raf = 0
    // Guess initial on-screen state synchronously so an above-the-fold
    // background paints immediately (no blank flash) while one mounted
    // off-screen never starts the loop. The observer refines this.
    let isVisible = isWithinViewport(container)
    let tabVisible = !document.hidden
    let modalOpen = getModalOpen()
    const mq = window.matchMedia(REDUCED_MOTION_QUERY)
    let reduced = mq.matches

    const isStill = () => reduced || (ctx?.isTooSlow?.() ?? false)
    const canRun = () => isVisible && tabVisible && !modalOpen && !isStill()

    let lastFrame = 0
    const loop = (t: number) => {
      if (!ctx || ctx.isContextLost()) { raf = 0; return }
      raf = requestAnimationFrame(loop)
      // 10% slack so frame-timing jitter on a 60 Hz display never drops frames.
      if (ctx.maxFps && t - lastFrame < (1000 / ctx.maxFps) * 0.9) return
      lastFrame = t
      ctx.render(t)
      if (isStill()) { stop(); paintStatic() }
    }
    const stop = () => {
      if (!raf) return
      cancelAnimationFrame(raf)
      raf = 0
      ctx?.onPause?.()
    }
    const start = () => { if (!raf && ctx && canRun()) raf = requestAnimationFrame(loop) }
    const sync = () => { if (canRun()) start(); else stop() }

    const paintStatic = () => { ctx?.renderStatic() }

    // ── GL resources (rebuildable on context restore) ──────────────────────
    let ro: ResizeObserver | null = null
    let onContextLost: ((e: Event) => void) | null = null
    let onContextRestored: (() => void) | null = null

    // False when setup() throws. Without WebGL (hardware acceleration off, a
    // blocklisted GPU, a VM or remote desktop) ogl throws building its
    // renderer. Uncaught, that error reached the nearest error boundary: the
    // contact section's dropped the whole section, Book a call and email
    // included, and the hero and testimonials have none, so it took the page to
    // app/error.tsx. Now the background just stays empty (HeroDoor keeps its CSS
    // placeholder, TestimonialsBg its gradient layers).
    const buildGl = (): boolean => {
      try {
        ctx = setup(container)
      } catch (err) {
        console.warn('[useWebGLBackground] setup failed, background left empty:', err)
        return false
      }
      ctx.resize()

      // A real resize clears the drawing buffer. While it holds still no loop
      // redraws it, so repaint the still frame or the background stays blank.
      ro = new ResizeObserver(() => {
        ctx?.resize()
        if (isStill()) paintStatic()
      })
      ro.observe(container)

      onContextLost = (e: Event) => {
        // preventDefault is required for the browser to fire `restored`. Stop
        // the loop; we rebuild from scratch on restore rather than attempting a
        // partial ogl recovery.
        e.preventDefault()
        stop()
      }
      onContextRestored = () => {
        teardownGl()
        if (!buildGl()) return
        if (isStill()) paintStatic()
        else sync()
      }
      ctx.canvas.addEventListener('webglcontextlost', onContextLost)
      ctx.canvas.addEventListener('webglcontextrestored', onContextRestored)
      return true
    }

    const teardownGl = () => {
      stop()
      ro?.disconnect()
      ro = null
      if (ctx) {
        if (onContextLost) ctx.canvas.removeEventListener('webglcontextlost', onContextLost)
        if (onContextRestored) ctx.canvas.removeEventListener('webglcontextrestored', onContextRestored)
        ctx.dispose()
      }
      ctx = null
    }

    // Nothing to pause or resume without a background.
    if (!buildGl()) return

    // ── Lifecycle signals (stable across GL rebuilds — observe the container) ─
    const io = new IntersectionObserver(([entry]) => {
      if (!entry) return
      isVisible = entry.isIntersecting
      sync()
    }, { rootMargin: `${ROOT_MARGIN_PX}px` })
    io.observe(container)

    const onVisibility = () => { tabVisible = !document.hidden; sync() }
    document.addEventListener('visibilitychange', onVisibility)

    const unsubscribeModal = subscribeToModalOpen(() => { modalOpen = getModalOpen(); sync() })

    const onReducedChange = (e: MediaQueryListEvent) => {
      reduced = e.matches
      if (reduced) { stop(); paintStatic() }
      else sync()
    }
    mq.addEventListener('change', onReducedChange)

    // Initial paint.
    if (isStill()) paintStatic()
    else sync()

    return () => {
      io.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
      unsubscribeModal()
      mq.removeEventListener('change', onReducedChange)
      teardownGl()
    }
  // Mount-only by design: setup and the ref are read once.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []) // react-doctor-disable-line react-doctor/exhaustive-deps
}

function isWithinViewport(el: HTMLElement): boolean {
  const rect = el.getBoundingClientRect()
  const vh = window.innerHeight || document.documentElement.clientHeight
  const vw = window.innerWidth || document.documentElement.clientWidth
  return (
    rect.bottom > -ROOT_MARGIN_PX &&
    rect.top < vh + ROOT_MARGIN_PX &&
    rect.right > -ROOT_MARGIN_PX &&
    rect.left < vw + ROOT_MARGIN_PX
  )
}
