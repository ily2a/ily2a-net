'use client'

import { useEffect, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { useAnimate } from 'motion/react'
import type { DemoDevice, DemoScreen } from '@/demos/catalog'
import { DemoDeviceContext } from '@/demos/device'
import CloseButton from '@/components/buttons/CloseButton'
import { pushModalOpen, popModalOpen } from '@/lib/modal-store'
import { FULLSCREEN_FADE } from '@/constants/animations'

// Demos are built at their exact design size (e.g. phone 375×812, web
// 1440×1024). The frame scales that fixed screen to whatever width the
// column gives it, so demo code can use the design's pixel values directly
// and still fit. The screen is `isolate overflow-hidden`, so demos can
// position sheets and overlays against it like a viewport.

/** Scales a fixed-size screen to the width of its box. */
function ScaledScreen({ width, height, className, children }: DemoScreen & { className: string; children: ReactNode }) {
  const boxRef = useRef<HTMLDivElement>(null)
  const screenRef = useRef<HTMLDivElement>(null)

  // Written straight to the DOM: resizing doesn't re-render the demo, and
  // when the design size changes (Web ↔ Mobile) the new scale is in place
  // before the browser paints.
  useLayoutEffect(() => {
    const box = boxRef.current
    const screen = screenRef.current
    if (!box || !screen) return
    const fit = (boxWidth: number) => {
      screen.style.transform = `scale(${boxWidth / width})`
      screen.style.visibility = boxWidth > 0 ? 'visible' : 'hidden'
    }
    fit(parseFloat(getComputedStyle(box).width) || 0)
    const ro = new ResizeObserver(([entry]) => {
      if (entry) fit(entry.contentRect.width)
    })
    ro.observe(box)
    return () => ro.disconnect()
  }, [width])

  return (
    <div ref={boxRef} className={`relative w-full overflow-hidden ${className}`} style={{ aspectRatio: `${width} / ${height}` }}>
      {/* Hidden until measured, so it never flashes at the wrong size. */}
      <div ref={screenRef} className="invisible absolute top-0 left-0 isolate overflow-hidden origin-top-left" style={{ width, height }}>
        {children}
      </div>
    </div>
  )
}

// Visitors should see the whole demo without scrolling, so a frame is never
// taller than the viewport less this: the floating nav at the bottom (24px
// offset, 64px pill, a 24px gap above it) and 24px of room on top.
const CLEARANCE = 136

// Full screen has no nav, only the X's row on top (8px padding, the 44px
// button, an 8px gap) and 8px of padding at the bottom.
const FULLSCREEN_CLEARANCE = 68

// What each frame adds around its screen, in px. The phone bezel: 10px of
// padding and a 1px border on each side. The browser window: a 1px border
// and its 40px address bar.
const CHROME: Record<DemoDevice, { x: number; y: number }> = {
  phone: { x: 22, y: 22 },
  browser: { x: 2, y: 42 },
}

/**
 * How wide a frame may get so all of it fits on screen. Its height follows
 * its width through the screen's aspect ratio, so capping the width caps the
 * height. The phone also stops at its design width. svh, not dvh, so it
 * doesn't rescale as mobile browser bars come and go.
 */
function frameMaxWidth(device: DemoDevice, { width, height }: DemoScreen) {
  const { x, y } = CHROME[device]
  const fit = `calc((100svh - ${CLEARANCE + y}px) * ${width / height} + ${x}px)`
  return device === 'phone' ? `max(220px, min(${width + x}px, ${fit}))` : `max(360px, ${fit})`
}

/**
 * Full screen: the screen alone, as big as it can be while still whole.
 * dvh is safe here because the page can't scroll underneath, so the
 * browser bars stay where they are.
 */
function fullscreenMaxWidth({ width, height }: DemoScreen) {
  return `min(100%, calc((100dvh - ${FULLSCREEN_CLEARANCE}px) * ${width / height}))`
}

// The phone's corners follow its rendered size (--radius-device* in
// globals.css), so the frame measures the screen's width in cqw against
// the sizing box around it. Inline, that's the frame less its bezel
// (10px padding and a 1px border a side: 22px, --spacing(5.5), as in
// CHROME.phone); full screen, it's all of it.
const PHONE = 'rounded-device p-2.5 [--device-screen-width:calc(100cqw-(--spacing(5.5)))]'

// Full screen drops the bezel: just the screen, on the page background.
const FULLSCREEN_FRAME =
  'group-open/fullscreen:rounded-none group-open/fullscreen:border-0 group-open/fullscreen:bg-clear ' +
  'group-open/fullscreen:p-0 group-open/fullscreen:shadow-none group-open/fullscreen:[--device-screen-width:100cqw]'

interface DeviceFrameProps {
  device: DemoDevice
  screen: DemoScreen
  /** Fake address for the browser frame's URL bar. */
  url?: string
  /** Shows the demo full screen, without the bezel. Used for phones. */
  fullscreen: boolean
  /** Called when full screen opens or closes, including by Escape or Android's back gesture. */
  onFullscreenChange: (open: boolean) => void
  /** Names the full-screen view for screen readers. */
  label: string
  children: ReactNode
}

/**
 * A phone bezel or a browser window around a demo screen. Both are the same
 * element tree, so switching Web ↔ Mobile restyles the frame around the
 * demo instead of remounting it, and the demo keeps its state. Full screen
 * works the same way, so you keep your place in the demo there too.
 */
export function DeviceFrame({ device, screen, url, fullscreen, onFullscreenChange, label, children }: DeviceFrameProps) {
  const phone = device === 'phone'
  const [scope, animate] = useAnimate<HTMLDivElement>()
  const holderRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)

  // Opens or closes the popover to match `fullscreen`, before paint. While
  // it's open the frame is out of the page, so its holder keeps the height
  // it had: the page behind doesn't shrink, and closing lands you back
  // where you were (Safari has no scroll anchoring to fix that up).
  useLayoutEffect(() => {
    const el = scope.current
    const holder = holderRef.current
    if (!el || !holder || !('showPopover' in el)) return
    const open = el.matches(':popover-open')
    if (fullscreen && !open) {
      holder.style.height = `${holder.getBoundingClientRect().height}px`
      el.showPopover()
      animate(el, { opacity: [0, 1] }, FULLSCREEN_FADE)
    } else if (!fullscreen) {
      if (open) el.hidePopover()
      holder.style.height = ''
    }
  }, [fullscreen, scope, animate])

  // While it's full screen, the page behind can't scroll, the WebGL
  // backgrounds pause, and focus moves to the X.
  useEffect(() => {
    if (!fullscreen) return
    const root = document.documentElement
    const overflow = root.style.overflow
    root.style.overflow = 'hidden'
    pushModalOpen()
    closeRef.current?.focus({ preventScroll: true })
    return () => {
      root.style.overflow = overflow
      popModalOpen()
    }
  }, [fullscreen])

  return (
    // Holds the frame's place on the page while it's full screen.
    <div ref={holderRef}>
      {/* A popover, so full screen can lift the frame into the top layer, above
          everything on the page, without remounting the demo. Closed, it's
          display: contents and the page lays out as if it weren't there.
          Escape and Android's back gesture close it (popover="auto"). */}
      <div
        ref={scope}
        popover="auto"
        onToggle={e => onFullscreenChange(e.newState === 'open')}
        role={fullscreen ? 'dialog' : undefined}
        aria-modal={fullscreen || undefined}
        aria-label={fullscreen ? label : undefined}
        className="group/fullscreen contents text-inherit open:fixed open:inset-0 open:m-0 open:flex open:size-full open:flex-col open:gap-2 open:overflow-hidden open:border-0 open:bg-background open:p-2"
      >
        <div className="hidden justify-end group-open/fullscreen:flex">
          <CloseButton ref={closeRef} onClick={() => onFullscreenChange(false)} />
        </div>
        <div
          // A query container the frame's width is measured against, for the phone's corners.
          className="@container mx-auto w-full max-w-(--frame-fit) group-open/fullscreen:my-auto group-open/fullscreen:max-w-(--frame-full)"
          // The whole frame fits on screen; the phone bezel also hugs its screen.
          style={{ '--frame-fit': frameMaxWidth(device, screen), '--frame-full': fullscreenMaxWidth(screen) } as CSSProperties}
        >
          <div
            // Read by the demo-hover: variant, which keeps hover off inside a phone.
            data-device={device}
            className={`w-full border border-glass-border bg-surface shadow-elevated ${
              phone ? PHONE : 'overflow-hidden rounded-card'
            } ${FULLSCREEN_FRAME}`}
          >
            {!phone && (
              <div aria-hidden="true" className="flex items-center gap-3 px-4 h-10 border-b border-glass-border">
                <div className="flex gap-1.5">
                  <span className="size-2.5 rounded-full bg-browser-dot" />
                  <span className="size-2.5 rounded-full bg-browser-dot" />
                  <span className="size-2.5 rounded-full bg-browser-dot" />
                </div>
                {url && (
                  <div className="flex-1 max-w-90 mx-auto truncate rounded-chip bg-glass-bg px-3 py-1 text-center text-caption text-text-secondary">
                    {url}
                  </div>
                )}
              </div>
            )}
            <ScaledScreen width={screen.width} height={screen.height} className={phone ? 'rounded-device-screen img-outline' : ''}>
              <DemoDeviceContext value={device}>{children}</DemoDeviceContext>
            </ScaledScreen>
          </div>
        </div>
      </div>
    </div>
  )
}
