import type { MetadataRoute } from 'next'
import { SITE_BRAND, SITE_DESCRIPTION } from '@/constants/site'
import { BACKGROUND } from '@/constants/tokens'

// Served at /manifest.webmanifest; Next adds the <link rel="manifest"> itself.
// Built from the site constants and tokens so the name, description and
// colours can't drift from the rest of the site.
const icon = (size: number, purpose: 'any' | 'maskable') => ({
  src: `/favicons/web-app-manifest-${size}x${size}.png`,
  sizes: `${size}x${size}`,
  type: 'image/png',
  purpose,
})

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: SITE_BRAND,
    short_name: SITE_BRAND,
    description: SITE_DESCRIPTION,
    start_url: '/',
    scope: '/',
    lang: 'en-GB',
    dir: 'ltr',
    display: 'standalone',
    theme_color: BACKGROUND,
    background_color: BACKGROUND,
    icons: [icon(192, 'any'), icon(192, 'maskable'), icon(512, 'any'), icon(512, 'maskable')],
  }
}
