export const SITE_URL  = process.env.NEXT_PUBLIC_SITE_URL || 'https://ily2a.net'
export const SITE_NAME = 'Ily Ameur'
/** Preferred Google Search site name (next to the favicon in SERPs). */
export const SITE_BRAND = 'ily2a'

export const EMAIL           = 'ily.a.ameur@gmail.com'
export const LINKEDIN_HANDLE = 'ily2a'
export const LINKEDIN_URL    = `https://linkedin.com/in/${LINKEDIN_HANDLE}`
export const X_HANDLE        = 'Ily_2A'
export const X_URL           = `https://x.com/${X_HANDLE}`
export const GITHUB_HANDLE   = 'ily2a'
export const GITHUB_URL      = `https://github.com/${GITHUB_HANDLE}`
/** ily2a/ui, the component library built from this site. Its home page links back here. */
export const LIBRARY_NAME    = 'ily2a/ui'
export const LIBRARY_URL     = 'https://ui.ily2a.net'
// Where the case study's library demos load from: the library's dev server (npm run dev there) in development.
export const LIBRARY_ORIGIN  = process.env.NODE_ENV === 'development' ? 'http://localhost:3100' : LIBRARY_URL
/** GitHub profile picture, served through next/image (next.config.ts remotePatterns). */
export const GITHUB_AVATAR_URL = 'https://avatars.githubusercontent.com/u/261652727?v=4'
/** Cal.com booking page, shown in the booking dialog's iframe. */
export const CAL_BOOKING_URL = 'https://cal.com/ily2a/intro'

/** Default share image (public/og-image.jpg) at its native size. */
export const OG_IMAGE = { url: '/og-image.jpg', width: 1200, height: 630 } as const

/** The hero door in a square, without the text (public/search-thumbnail.jpg). The homepage
 *  names it as primaryImageOfPage so Google's square search-result thumbnail
 *  shows this instead of whatever page image it picks. A hint, not a guarantee. */
export const SEARCH_THUMBNAIL = { url: '/search-thumbnail.jpg', width: 916, height: 916 } as const

export const SITE_DESCRIPTION =
  "I'm a Design Engineer crafting end-to-end product experiences. Systems thinking, complex flows, and production-ready UI, shipped across 10+ industries."

export const CRAFT_DESCRIPTION =
  'End-to-end product design across 10+ industries. Increasingly, I build what I design.'
