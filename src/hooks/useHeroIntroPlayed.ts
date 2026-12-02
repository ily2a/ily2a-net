import { useSyncExternalStore } from 'react'

const KEY = 'hero_intro_played'

// Storage access can THROW (not just return null): Chrome "block all cookies",
// sandboxed iframes without allow-same-origin, etc. raise SecurityError on the
// mere property access. This module is imported on every route, so an unguarded
// throw here would abort chunk init and leave the whole site non-interactive.
// Wrap both sides so a storage failure falls back to the in-memory flag only.
function safeGet(key: string): string | null {
  try { return sessionStorage.getItem(key) } catch { return null }
}
function safeSet(key: string, value: string): void {
  try { sessionStorage.setItem(key, value) } catch { /* storage blocked — in-memory only */ }
}

// Module-level cache — persists across client-side navigation within the same
// JS session, so re-mounts read `true` and there's no flash. Seeded from
// sessionStorage so a later full page load in the same tab session still
// knows the hero was seen.
// Note: this flag persists across HMR in dev (module state survives hot reload),
// so animations won't replay after a save — clear sessionStorage to reset manually.
let _played = typeof window !== 'undefined' && safeGet(KEY) === '1'

// Read-only from React's side: only markHeroIntroPlayed() changes the flag,
// and it doesn't notify, so there's nothing to subscribe to.
const subscribe         = (): (() => void) => () => {}
const getSnapshot       = (): boolean => _played
const getServerSnapshot = (): boolean => false

/** Whether the hero intro has played in this tab session. */
export function useHeroIntroPlayed(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}

/**
 * HeroSection calls this once mounted, so only reaching the hero counts:
 * landing on a case study first still gets the intro on the way home.
 * No notify: the mounted hero keeps the intro it's playing; later mounts read
 * true and skip it.
 */
export function markHeroIntroPlayed(): void {
  if (_played) return
  _played = true
  safeSet(KEY, '1')
}
