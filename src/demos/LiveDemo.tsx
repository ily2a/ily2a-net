'use client'

import { useLayoutEffect, useRef, useState } from 'react'
import { m, useAnimate, useInView } from 'motion/react'
import { DEMO_CATALOG, isDemoId, type DemoDevice, type DemoMeta } from '@/demos/catalog'
import { DEMO_COMPONENTS } from '@/demos/registry'
import { DeviceFrame } from '@/demos/DeviceFrames'
import SilentErrorBoundary from '@/components/errors/SilentErrorBoundary'
import Button from '@/components/buttons/Button'
import { EASE_OUT, SPRING_SNAP } from '@/constants/animations'
import { BREAKPOINTS, FINE_POINTER_QUERY } from '@/constants/tokens'
import { useMediaQuery } from '@/hooks/useMediaQuery'

interface LiveDemoProps {
  demo?: string
  caption?: string
}

// Below the tab breakpoint a 1440px web page would be too small to use, so
// a demo built for both frames shows its phone layout there, with no switch.
const NARROW = `(max-width: ${BREAKPOINTS.TAB - 1}px)`

// Full screen is for phones only: narrow, and touch rather than a mouse.
// With a mouse the custom cursor is on, and a full-screen demo would cover
// it. It also needs the Popover API (iOS 17+), which lifts the frame above
// the page.
const SUPPORTS_POPOVER = typeof HTMLElement !== 'undefined' && 'showPopover' in HTMLElement.prototype

/** Four corner arrows pointing out. 20px at a 1.5 stroke, like the other
 *  glyphs in pills (Back to top, Email me). */
const EXPAND_ICON = (
  <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" />
  </svg>
)

const SWITCH_OPTIONS = [
  { device: 'browser', label: 'Web' },
  { device: 'phone', label: 'Mobile' },
] as const

/** Web / Mobile toggle. The chip slides to the picked side. */
function DeviceSwitch({ value, onChange }: { value: DemoDevice; onChange: (device: DemoDevice) => void }) {
  return (
    <div role="group" aria-label="Show the demo as" className="relative grid grid-cols-2 rounded-control border border-glass-border bg-glass-bg p-0.5">
      <m.span
        aria-hidden="true"
        className="absolute inset-y-0.5 left-0.5 w-[calc(50%-2px)] rounded-thumb bg-switch-thumb shadow-thumb"
        initial={false}
        animate={{ x: value === 'phone' ? '100%' : '0%' }}
        transition={SPRING_SNAP}
      />
      {SWITCH_OPTIONS.map(option => {
        const active = option.device === value
        return (
          <m.button
            key={option.device}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.device)}
            className="relative min-w-16 px-3 py-1 text-caption"
            initial={false}
            animate={{ color: active ? 'var(--color-text-primary)' : 'var(--color-text-secondary)' }}
            transition={SPRING_SNAP}
          >
            {option.label}
          </m.button>
        )
      })}
    </div>
  )
}

// A live, coded demo inside a case study. The frame renders straight away
// so the space is reserved and nothing shifts. The demo's chunk and font
// load only when it gets within ~600px of the viewport. A demo that throws
// leaves an empty frame instead of breaking the page.
export default function LiveDemo({ demo, caption }: LiveDemoProps) {
  const ref = useRef<HTMLElement>(null)
  const inView = useInView(ref, { once: true, margin: '600px 0px' })
  // The server renders the wide layout without full screen; phones switch on hydration.
  const narrow      = useMediaQuery(NARROW)
  const finePointer = useMediaQuery(FINE_POINTER_QUERY, true)
  const onPhone     = narrow && !finePointer && SUPPORTS_POPOVER
  const [picked, setPicked] = useState<DemoDevice>('browser')
  const [fullscreen, setFullscreen] = useState(false)
  const [frameRef, animate] = useAnimate<HTMLDivElement>()
  const fullscreenButtonRef = useRef<HTMLButtonElement>(null)

  const id = isDemoId(demo) ? demo : null
  const meta: DemoMeta | null = id ? DEMO_CATALOG[id] : null
  const { browser, phone } = meta?.screens ?? {}
  // Full screen is always the phone layout, even if the phone turns sideways.
  const device: DemoDevice = phone && (!browser || narrow || picked === 'phone' || fullscreen) ? 'phone' : 'browser'

  const onFullscreenChange = (open: boolean) => {
    setFullscreen(open)
    // Closing hands focus back to the button that opened it.
    if (!open) fullscreenButtonRef.current?.focus({ preventScroll: true })
  }

  // The new frame fades in. The demo inside stays mounted, so whatever
  // you'd done in it carries over to the other layout.
  const shown = useRef(device)
  useLayoutEffect(() => {
    if (shown.current === device || !frameRef.current) return
    shown.current = device
    animate(frameRef.current, { opacity: [0, 1], y: [8, 0] }, { duration: 0.35, ease: EASE_OUT })
  }, [device, animate, frameRef])

  const screen = device === 'phone' ? phone : browser
  if (!id || !meta || !screen) {
    if (process.env.NODE_ENV !== 'production') console.warn(`[LiveDemo] unknown demo id: ${demo}`)
    return null
  }

  const Demo = DEMO_COMPONENTS[id]
  const content = inView
    ? <SilentErrorBoundary><Demo device={device} /></SilentErrorBoundary>
    : <div className="skeleton absolute inset-0" />

  return (
    <figure ref={ref} className="flex flex-col gap-3 w-full">
      <div className="flex items-center justify-between gap-3">
        <span className="text-overline text-brand">Live demo · try it</span>
        {browser && phone && !narrow && <DeviceSwitch value={device} onChange={setPicked} />}
      </div>
      <div ref={frameRef}>
        <DeviceFrame
          device={device}
          screen={screen}
          url={meta.url}
          fullscreen={fullscreen}
          onFullscreenChange={onFullscreenChange}
          label={`${meta.title} (full screen)`}
        >
          {content}
        </DeviceFrame>
      </div>
      {onPhone && phone && (
        <Button
          ref={fullscreenButtonRef}
          type="button"
          aria-haspopup="dialog"
          onClick={() => setFullscreen(true)}
          whileTap={{ scale: 0.97 }}
          transition={SPRING_SNAP}
          variant="glass"
          className="self-center gap-2 btn-label"
        >
          {EXPAND_ICON}
          View full screen
        </Button>
      )}
      {caption && (
        <figcaption className="text-caption text-text-secondary text-center">{caption}</figcaption>
      )}
    </figure>
  )
}
