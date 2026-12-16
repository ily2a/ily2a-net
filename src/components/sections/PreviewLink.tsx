'use client'

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type PointerEvent, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, m } from 'motion/react'
import { POPOVER_IN, POPOVER_OUT, POPOVER_SCALE, SHIFT_8 } from '@/constants/animations'
import { GlassCard } from '@/components/effects/Glass'

const OPEN_DELAY  = 40  // ms: a pointer just passing over doesn't open it
const CLOSE_DELAY = 120 // ms: time to cross from the link into the card
const EDGE        = 16  // px kept clear of the viewport's edges
// A card's height, gap included, to decide before it mounts whether it fits
// below the link (its exact size places it once mounted).
const ESTIMATED_HEIGHT = 220

// A false server snapshot keeps createPortal off the server render.
const subscribeMounted = () => () => {}
const getMountedSnapshot = () => true
const getMountedServerSnapshot = () => false

interface PreviewLinkProps {
  href: string
  /** Where it goes, for screen readers: the words alone don't say it. */
  label: string
  /** What the card shows. It mounts as the card opens, so its animation plays
   *  each time. Without one, this is a plain link. */
  card: ReactNode
  children: ReactNode
}

/**
 * A link in the hero statement that, with a mouse or trackpad hovering it or a
 * keyboard focusing it, shows a card. On touch (phones, tablets) there's no
 * hover, so the first tap opens the card instead of the link; a tap outside
 * closes it, and a tap on the card or the link again follows it.
 */
export default function PreviewLink({ href, label, card, children }: PreviewLinkProps) {
  const linkRef = useRef<HTMLAnchorElement>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  const timer   = useRef(0)
  // The press that leads to the next click was a finger or stylus.
  const tapped  = useRef(false)
  const mounted = useSyncExternalStore(subscribeMounted, getMountedSnapshot, getMountedServerSnapshot)
  // null = closed; otherwise which side of the link the card opens on.
  const [open, setOpen] = useState<{ above: boolean } | null>(null)

  const show = () => {
    window.clearTimeout(timer.current)
    const link = linkRef.current
    if (!link || !card) return
    const { top, bottom } = link.getBoundingClientRect()
    const fitsBelow = bottom + ESTIMATED_HEIGHT <= window.innerHeight - EDGE
    setOpen({ above: !fitsBelow && top - ESTIMATED_HEIGHT >= EDGE })
  }
  const hide = () => {
    window.clearTimeout(timer.current)
    setOpen(null)
  }
  const later = (action: () => void, delay: number) => {
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(action, delay)
  }

  const onPointerEnter = (e: PointerEvent) => { if (e.pointerType === 'mouse') later(show, OPEN_DELAY) }
  const onPointerLeave = (e: PointerEvent) => { if (e.pointerType === 'mouse') later(hide, CLOSE_DELAY) }
  // Entering the card only has to stop a pending close: it's open already.
  const onCardEnter = (e: PointerEvent) => { if (e.pointerType === 'mouse') window.clearTimeout(timer.current) }

  useEffect(() => () => window.clearTimeout(timer.current), [])

  // While open: Escape, a press elsewhere, scrolling or resizing closes it.
  const isOpen = open !== null
  useEffect(() => {
    if (!isOpen) return
    const close = () => {
      window.clearTimeout(timer.current)
      setOpen(null)
    }
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape') close() }
    const onPointerDown = (e: globalThis.PointerEvent) => {
      const target = e.target as Node
      if (!linkRef.current?.contains(target) && !cardRef.current?.contains(target)) close()
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('scroll', close, { passive: true })
    window.addEventListener('resize', close)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('scroll', close)
      window.removeEventListener('resize', close)
    }
  }, [isOpen])

  return (
    <>
      <a
        ref={linkRef}
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="text-text-primary font-bold"
        onPointerEnter={onPointerEnter}
        onPointerLeave={onPointerLeave}
        onPointerDown={(e) => { tapped.current = e.pointerType === 'touch' || e.pointerType === 'pen' }}
        onClick={(e) => {
          // First tap on touch: preview the card. With it open, the tap goes through.
          if (tapped.current && !open && card) {
            e.preventDefault()
            show()
          }
          tapped.current = false
        }}
        // Keyboard focus only: a click also focuses the link, and that
        // shouldn't open the card on its way to a new tab.
        onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) show() }}
        // Focus moving into the card (a tap or click on it) isn't leaving.
        onBlur={(e) => { if (!cardRef.current?.contains(e.relatedTarget as Node | null)) hide() }}
      >
        {children}
        <span className="sr-only">, {label}, opens in new tab</span>
      </a>
      {mounted && card && createPortal(
        <AnimatePresence>
          {open && (
            <PreviewCard
              ref={cardRef}
              link={linkRef}
              above={open.above}
              href={href}
              onPointerEnter={onCardEnter}
              onPointerLeave={onPointerLeave}
            >
              {card}
            </PreviewCard>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </>
  )
}

interface PreviewCardProps {
  ref: RefObject<HTMLDivElement | null>
  link: RefObject<HTMLAnchorElement | null>
  above: boolean
  href: string
  onPointerEnter: (e: PointerEvent) => void
  onPointerLeave: (e: PointerEvent) => void
  children: ReactNode
}

function PreviewCard({ ref, link, above, href, onPointerEnter, onPointerLeave, children }: PreviewCardProps) {
  const innerRef = useRef<HTMLDivElement>(null)

  // Place it before the first paint: under the link (or over it, when there's
  // no room below), lined up with its start, kept EDGE clear of the viewport,
  // and growing from the link's centre.
  useLayoutEffect(() => {
    const wrap = ref.current
    const inner = innerRef.current
    const anchor = link.current
    if (!wrap || !inner || !anchor) return
    const r = anchor.getBoundingClientRect()
    const left = Math.max(EDGE, Math.min(r.left, window.innerWidth - wrap.offsetWidth - EDGE))
    wrap.style.left = `${left}px`
    wrap.style.top = `${above ? r.top - wrap.offsetHeight : r.bottom}px`
    inner.style.transformOrigin = `${r.left + r.width / 2 - left}px ${above ? '100%' : '0'}`
  }, [ref, link, above])

  const from = { opacity: 0, scale: POPOVER_SCALE, y: above ? SHIFT_8 : -SHIFT_8 }
  return (
    // The padding bridges the 8px gap, so the pointer can cross from the link
    // into the card without closing it.
    <div
      ref={ref}
      className={`fixed left-0 top-0 z-float ${above ? 'pb-2' : 'pt-2'}`}
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
    >
      <m.div
        ref={innerRef}
        initial={from}
        animate={{ opacity: 1, scale: 1, y: 0, transition: POPOVER_IN }}
        exit={{ ...from, transition: POPOVER_OUT }}
      >
        {/* The link's own label says where it goes; the card is a preview
            for sighted mouse and keyboard users, clickable but out of the
            tab order and the accessibility tree. */}
        <GlassCard
          as="a"
          overlay
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          tabIndex={-1}
          aria-hidden="true"
          className="flex flex-col gap-3 p-4"
        >
          {children}
        </GlassCard>
      </m.div>
    </div>
  )
}
