'use client'

import { useEffect, useRef, useState, useCallback, type MouseEvent } from 'react'
import { m } from 'motion/react'
import { INSTANT } from '@/constants/animations'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'
import { scrollToElement } from '@/lib/scroll'

export interface TocItem {
  id: string
  label: string
  level: number
}

// A heading is current once its top is within this distance of the viewport
// top: just below where a click lands it (scroll-mt-4), so a short section's
// next heading doesn't take over the moment you arrive.
const ACTIVE_LINE_PX = 96

export default function TableOfContents({ items }: { items: TocItem[] }) {
  const [activeId, setActiveId] = useState<string | null>(null)
  const prefersReduced = usePrefersReducedMotion()
  // Set by a click: that item stays current until the visitor scrolls,
  // presses a key or taps, so the click's own smooth scroll (or a last section
  // that can't reach the top) never hands it to a neighbour.
  const clickedId = useRef<string | null>(null)

  useEffect(() => {
    if (!items.length) return

    let rafId: number | null = null
    function onScroll() {
      if (rafId || clickedId.current) return
      rafId = requestAnimationFrame(() => {
        rafId = null
        // At the very bottom the last headings can't reach the line, so the
        // lowest one in the top half of the screen is current.
        const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2
        const line = atBottom ? window.innerHeight / 2 : ACTIVE_LINE_PX
        let best: string | null = null
        for (const { id } of items) {
          const el = document.getElementById(id)
          if (!el) continue
          if (el.getBoundingClientRect().top <= line) best = id
        }
        setActiveId(best)
      })
    }
    const release = () => { clickedId.current = null }

    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('wheel', release, { passive: true })
    window.addEventListener('touchstart', release, { passive: true })
    window.addEventListener('pointerdown', release)
    window.addEventListener('keydown', release)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('wheel', release)
      window.removeEventListener('touchstart', release)
      window.removeEventListener('pointerdown', release)
      window.removeEventListener('keydown', release)
      if (rafId) cancelAnimationFrame(rafId)
    }
  }, [items])

  const handleClick = useCallback((e: MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault()
    clickedId.current = id
    setActiveId(id)
    // preventDefault also cancels the rest of the native jump, so redo it:
    // write the #hash (replaceState: no extra history entry; Next's router
    // syncs with it) and move focus to the heading (tabIndex={-1}), so screen
    // readers and the next Tab carry on from there. preventScroll leaves the
    // scrolling to the animation below.
    window.history.replaceState(null, '', `#${id}`)
    document.getElementById(id)?.focus({ preventScroll: true })
    // rAF lets pending layout work (lazy images, ResizeObserver) settle
    // before the target position is measured.
    requestAnimationFrame(() => {
      scrollToElement(document.getElementById(id), prefersReduced)
    })
  }, [prefersReduced])

  if (!items.length) return null

  return (
    <nav aria-label="On this page">
      <p className="text-eyebrow text-muted-foreground mb-3">
        On this page
      </p>
      {/* role="list" re-declared: Safari+VoiceOver drops the implicit list role when list-style is removed. */}
      {/* react-doctor-disable-next-line react-doctor/no-redundant-roles */}
      <ul className="flex flex-col" role="list">
        {items.map(({ id, label, level }) => (
          <li key={id}>
            <m.a
              href={`#${id}`}
              onClick={(e) => handleClick(e, id)}
              aria-current={activeId === id ? 'location' : undefined}
              className={`block text-toc py-1.25 border-l ${level === 3 ? 'pl-6' : 'pl-3'}`}
              animate={{
                color: activeId === id ? 'var(--color-foreground)' : 'var(--color-muted-foreground)',
                borderColor: activeId === id ? 'var(--color-primary)' : 'var(--color-glass-border)',
              }}
              // Always set: turning whileHover off while the pointer is on the
              // item (it becomes active under it after a click) drops Motion's
              // pointerleave listener, and the hover style then stuck on once
              // the item went inactive again. The active item keeps its border.
              whileHover={{
                color: 'var(--color-foreground)',
                borderColor: activeId === id ? 'var(--color-primary)' : 'var(--color-border-hover)',
              }}
              // Instant hover / active swaps — frequent pointer sweeps shouldn't lag (hover restraint, design.md).
              transition={INSTANT}
            >
              {label}
            </m.a>
          </li>
        ))}
      </ul>
    </nav>
  )
}
