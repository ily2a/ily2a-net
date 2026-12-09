import { describe, it, expect } from 'vitest'
import { toWeeks } from '@/lib/github'

// 2026-12-06 is a Sunday.
const day = (date: string, level = 1) => ({ date, level })

describe('toWeeks', () => {
  it('starts a new week on Sunday and puts each day on its weekday row', () => {
    const weeks = toWeeks([day('2026-12-05', 2), day('2026-12-06', 3), day('2026-12-09', 4)])
    expect(weeks).toEqual([
      [null, null, null, null, null, null, 2],
      [3, null, null, 4, null, null, null],
    ])
  })

  it('keeps only the last `count` weeks', () => {
    const days = Array.from({ length: 21 }, (_, i) => day(`2026-11-${String(i + 8).padStart(2, '0')}`))
    const weeks = toWeeks(days, 2)
    expect(weeks).toHaveLength(2)
    expect(weeks[0]).toEqual([1, 1, 1, 1, 1, 1, 1])
  })

  it('drops weeks with no contributions', () => {
    const weeks = toWeeks([day('2026-11-29', 2), day('2026-12-06', 0), day('2026-12-13', 1)])
    expect(weeks).toEqual([
      [2, null, null, null, null, null, null],
      [1, null, null, null, null, null, null],
    ])
  })

  it('clamps levels to 0–4', () => {
    expect(toWeeks([day('2026-12-06', 9), day('2026-12-07', -1)])[0]?.slice(0, 2)).toEqual([4, 0])
  })
})
