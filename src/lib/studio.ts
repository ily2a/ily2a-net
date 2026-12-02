// The embedded Sanity Studio's route (basePath in sanity.config.ts). Site-only
// chrome (the custom cursor) and visitor analytics stay out of it.
export const STUDIO_PATH = '/studio'

export const isStudioPath = (pathname: string): boolean =>
  pathname === STUDIO_PATH || pathname.startsWith(`${STUDIO_PATH}/`)

// beforeSend for Vercel Analytics and Speed Insights: editing sessions in the
// Studio aren't site visits, so their events are dropped.
export function dropStudioEvents<T extends { url: string }>(event: T): T | null {
  try {
    return isStudioPath(new URL(event.url).pathname) ? null : event
  } catch {
    return event
  }
}
