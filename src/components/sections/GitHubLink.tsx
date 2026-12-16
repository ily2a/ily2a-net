'use client'

import { useEffect, type ReactNode } from 'react'
import Image from 'next/image'
import { animate, m, useMotionValue, useTransform } from 'motion/react'
import PreviewLink from '@/components/sections/PreviewLink'
import { CELL_POP, CELL_SCALE, CELL_WAVE, COUNT_UP } from '@/constants/animations'
import { GITHUB_AVATAR_URL, GITHUB_HANDLE, GITHUB_URL } from '@/constants/site'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'
import type { GitHubActivity } from '@/lib/github'

const CELL = ['bg-contribution-0', 'bg-contribution-1', 'bg-contribution-2', 'bg-contribution-3', 'bg-contribution-4'] as const

const formatCount = (n: number) => Math.round(n).toLocaleString('en-GB')

/**
 * "dark side" in the hero statement: a link to GitHub whose card shows the
 * weeks of contributions. Without data (the API failed) it's a plain link.
 */
export default function GitHubLink({ activity, children }: { activity: GitHubActivity | null; children: ReactNode }) {
  return (
    <PreviewLink href={GITHUB_URL} label="my GitHub profile" card={activity && <Activity activity={activity} />}>
      {children}
    </PreviewLink>
  )
}

function Activity({ activity }: { activity: GitHubActivity }) {
  const reduced = usePrefersReducedMotion()
  const count   = useMotionValue(reduced ? activity.total : 0)
  const shown   = useTransform(count, formatCount)

  useEffect(() => {
    if (reduced) return
    const controls = animate(count, activity.total, COUNT_UP)
    return () => controls.stop()
  }, [count, activity.total, reduced])

  return (
    <>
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
    </>
  )
}
