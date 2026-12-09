import { GITHUB_HANDLE } from '@/constants/site'

/** GitHub's own quartiles: 0 = no contributions that day, 4 = the busiest. */
export type ContributionLevel = 0 | 1 | 2 | 3 | 4

/** One week, Sunday first. null = a day outside the data (after today). */
export type ContributionWeek = (ContributionLevel | null)[]

export interface GitHubActivity {
  /** Contributions in the last year. */
  total: number
  /** The weeks with a contribution, oldest first (at most ACTIVITY_WEEKS). */
  weeks: ContributionWeek[]
}

/** The most weeks the hero's GitHub hover card shows: past this the squares,
 *  which share the card's width, would get too small (~8px). */
export const ACTIVITY_WEEKS = 26

interface ApiDay { date: string; level: number }

// GitHub has no public API for the contribution graph without a token, so this
// reads it through github-contributions-api.jogruber.de, which scrapes the
// public profile page. ?y=last = the last 365 days up to today.
const API_URL = `https://github-contributions-api.jogruber.de/v4/${GITHUB_HANDLE}?y=last`

function toLevel(level: number): ContributionLevel {
  return Math.min(4, Math.max(0, Math.round(level))) as ContributionLevel
}

/**
 * Groups days (oldest first, YYYY-MM-DD) into Sunday-first weeks, drops the
 * weeks with no contributions (the card shows activity, not the empty
 * stretches; its count is still the whole year's) and keeps the last `count`.
 * Each week has 7 slots indexed by weekday, so a week the data starts or stops
 * inside keeps its days on the right rows.
 */
export function toWeeks(days: ApiDay[], count = ACTIVITY_WEEKS): ContributionWeek[] {
  const weeks: ContributionWeek[] = []
  let week: ContributionWeek | null = null
  for (const { date, level } of days) {
    const weekday = new Date(`${date}T00:00:00Z`).getUTCDay()
    if (!week || weekday === 0) {
      week = Array<ContributionLevel | null>(7).fill(null)
      weeks.push(week)
    }
    week[weekday] = toLevel(level)
  }
  return weeks.filter((w) => w.some((level) => level !== null && level > 0)).slice(-count)
}

/**
 * The hero hover card's data, cached for a day. Returns null on any failure
 * (API down, slow, or changed shape): the link then works without its card.
 */
export async function fetchGitHubActivity(): Promise<GitHubActivity | null> {
  try {
    const res = await fetch(API_URL, {
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(5000),
    })
    if (!res.ok) return null
    const data = (await res.json()) as { total?: { lastYear?: unknown }; contributions?: unknown }
    const total = data.total?.lastYear
    if (typeof total !== 'number' || !Array.isArray(data.contributions)) return null
    const weeks = toWeeks(data.contributions as ApiDay[])
    return weeks.length ? { total, weeks } : null
  } catch {
    return null
  }
}
