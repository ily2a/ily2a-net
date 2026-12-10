'use client'

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type PointerEvent, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import Image from 'next/image'
import { AnimatePresence, animate, m, useMotionValue, useTransform } from 'motion/react'
import { CELL_POP, CELL_SCALE, CELL_WAVE, COUNT_UP, POPOVER_IN, POPOVER_OUT, POPOVER_SCALE, SHIFT_8 } from '@/constants/animations'
import { GITHUB_AVATAR_URL, GITHUB_HANDLE, GITHUB_URL } from '@/constants/site'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'
import type { GitHubActivity } from '@/lib/github'
import { GlassCard } from '@/components/effects/Glass'

const OPEN_DELAY  = 40  // ms: a pointer just passing over doesn't open it
const CLOSE_DELAY = 120 // ms: time to cross from the link into the card
const EDGE        = 16  // px kept clear of the viewport's edges
// The card's height, gap included, to decide before it mounts whether it fits
// below the link (its exact size places it once mounted).
const ESTIMATED_HEIGHT = 220

const CELL = ['bg-contribution-0', 'bg-contribution-1', 'bg-contribution-2', 'bg-contribution-3', 'bg-contribution-4'] as const

// A false server snapshot keeps createPortal off the server render.
const subscribeMounted = () => () => {}
const getMountedSnapshot = () => true
const getMountedServerSnapshot = () => false

const formatCount = (n: number) => Math.round(n).toLocaleString('en-GB')

/**
 * "dark side" in the hero statement: a link to GitHub that, with a mouse or
 * trackpad hovering it or a keyboard focusing it, shows a card with the weeks
 * of contributions. On touch (phones, tablets) there's no hover, so the first
 * tap opens the card instead of the link; a tap outside closes it, and a tap on
 * the card or the link again opens GitHub. Without data (the API failed) it's
 * a plain link.
 */
export default function GitHubLink({ activity, children }: { activity: GitHubActivity | null; children: ReactNode }) {
  const linkRef = useRef<HTMLAnchorElement>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  const timer   = useRef(0)
  // The press that leads to the next click was a finger or stylus.
  const tapped  = useRef(false)
  const mounted = useSyncExternalStore(subscribeMounted, getMountedSnapshot, getMountedServerSnapshot)
  // null = closed; otherwise which side of the link the card opens on.
  const [card, setCard] = useState<{ above: boolean } | null>(null)

  const show = () => {
    window.clearTimeout(timer.current)
    const link = linkRef.current
    if (!link || !activity) return
    const { top, bottom } = link.getBoundingClientRect()
    const fitsBelow = bottom + ESTIMATED_HEIGHT <= window.innerHeight - EDGE
    setCard({ above: !fitsBelow && top - ESTIMATED_HEIGHT >= EDGE })
  }
  const hide = () => {
    window.clearTimeout(timer.current)
    setCard(null)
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
  const isOpen = card !== null
  useEffect(() => {
    if (!isOpen) return
    const close = () => {
      window.clearTimeout(timer.current)
      setCard(null)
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
        href={GITHUB_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="text-text-primary font-bold"
        onPointerEnter={onPointerEnter}
        onPointerLeave={onPointerLeave}
        onPointerDown={(e) => { tapped.current = e.pointerType === 'touch' || e.pointerType === 'pen' }}
        onClick={(e) => {
          // First tap on touch: preview the card. With it open, the tap goes through.
          if (tapped.current && !card && activity) {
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
        <span className="sr-only">, my GitHub profile, opens in new tab</span>
      </a>
      {mounted && activity && createPortal(
        <AnimatePresence>
          {card && (
            <ActivityCard
              ref={cardRef}
              link={linkRef}
              above={card.above}
              activity={activity}
              onPointerEnter={onCardEnter}
              onPointerLeave={onPointerLeave}
            />
          )}
        </AnimatePresence>,
        document.body,
      )}
    </>
  )
}

interface ActivityCardProps {
  ref: RefObject<HTMLDivElement | null>
  link: RefObject<HTMLAnchorElement | null>
  above: boolean
  activity: GitHubActivity
  onPointerEnter: (e: PointerEvent) => void
  onPointerLeave: (e: PointerEvent) => void
}

function ActivityCard({ ref, link, above, activity, onPointerEnter, onPointerLeave }: ActivityCardProps) {
  const innerRef = useRef<HTMLDivElement>(null)
  const reduced  = usePrefersReducedMotion()
  const count    = useMotionValue(reduced ? activity.total : 0)
  const shown    = useTransform(count, formatCount)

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

  useEffect(() => {
    if (reduced) return
    const controls = animate(count, activity.total, COUNT_UP)
    return () => controls.stop()
  }, [count, activity.total, reduced])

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
          href={GITHUB_URL}
          target="_blank"
          rel="noopener noreferrer"
          tabIndex={-1}
          aria-hidden="true"
          className="flex flex-col gap-3 p-4"
        >
          <span className="flex items-center gap-3">
            <Image
              src={GITHUB_AVATAR_URL}
              alt=""
              width={40}
              height={40}
              sizes="40px"
              className="size-10 rounded-full shrink-0 img-outline"
            />
            <span className="flex flex-col gap-0.5">
              <span className="text-handle text-text-primary">@{GITHUB_HANDLE}</span>
              <span className="text-caption text-text-secondary">
                {/* The final number, hidden, holds the width so the words
                    after it don't shift while it counts up. */}
                <span className="inline-grid tabular-nums text-text-primary">
                  <span className="invisible col-start-1 row-start-1">{formatCount(activity.total)}</span>
                  <m.span className="col-start-1 row-start-1 text-right">{shown}</m.span>
                </span>
                {' '}contributions in the last year
              </span>
            </span>
          </span>
          {/* The weeks share the card's width (set by the header), so fewer
              weeks means bigger squares. */}
          <span className="grid grid-flow-col grid-rows-7 auto-cols-fr gap-0.75">
            {activity.weeks.flatMap((week, wi) => week.map((level, di) => {
              // A cell IS its position (week, weekday): the grid never
              // reorders, so the indexes are the right keys.
              const cell = wi * 7 + di
              return level === null
                ? <span key={cell} className="aspect-square" />
                : (
                  <m.span
                    key={cell}
                    className={`aspect-square rounded-contribution ${CELL[level]}`}
                    initial={{ opacity: 0, scale: CELL_SCALE }}
                    animate={{ opacity: 1, scale: 1 }}
                    // One by one, a week (column) at a time, left to right,
                    // over CELL_WAVE.span seconds however many weeks there are.
                    transition={{ ...CELL_POP, delay: CELL_WAVE.start + (cell / (activity.weeks.length * 7)) * CELL_WAVE.span }}
                  />
                )
            }))}
          </span>
        </GlassCard>
      </m.div>
    </div>
  )
}
