import { Suspense } from 'react'
import HeroSection from '@/components/sections/HeroSection'
import CraftSection from '@/components/sections/CraftSection'
import TestimonialsSection from '@/components/sections/TestimonialsSection'
import CapabilitiesSection from '@/components/sections/CapabilitiesSection'
import ContactSection from '@/components/sections/ContactSection'
import FloatingNav from '@/components/nav/FloatingNav'
import ScrollToSection from '@/components/nav/ScrollToSection'
import SilentErrorBoundary from '@/components/errors/SilentErrorBoundary'
import { fetchSanityList } from '@/sanity/lib/live'
import { CASE_STUDIES_FEATURED_QUERY } from '@/sanity/lib/queries'
import { SITE_URL, SITE_NAME, SEARCH_THUMBNAIL } from '@/constants/site'
import { safeJsonLd } from '@/lib/json-ld'
import { fetchGitHubActivity } from '@/lib/github'
import type { ProjectCardData } from '@/components/sections/ProjectCard'

// Homepage WebPage node. Joins the layout's WebSite/Person graph by @id and names
// the preferred search thumbnail. Static, so it's serialized once at module load.
const jsonLdString = safeJsonLd({
  "@context": "https://schema.org",
  "@type": "WebPage",
  "@id": `${SITE_URL}/#webpage`,
  "url": SITE_URL,
  "inLanguage": "en-GB",
  "isPartOf": { "@id": `${SITE_URL}/#website` },
  "about": { "@id": `${SITE_URL}/#person` },
  "primaryImageOfPage": {
    "@type": "ImageObject",
    "url": `${SITE_URL}${SEARCH_THUMBNAIL.url}`,
    "width": SEARCH_THUMBNAIL.width,
    "height": SEARCH_THUMBNAIL.height,
  },
})

export default async function Home() {
  const [projects, github] = await Promise.all([
    fetchSanityList<ProjectCardData>('page.tsx', CASE_STUDIES_FEATURED_QUERY),
    fetchGitHubActivity(),
  ])

  return (
    <main id="main-content">
      {/* JSON-LD structured data, serialized through safeJsonLd() — trusted, not user HTML. */}
      {/* react-doctor-disable-next-line react-doctor/no-danger */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString }} />
      <Suspense fallback={null}>
        <ScrollToSection />
      </Suspense>
      <SilentErrorBoundary><FloatingNav afterHeroIntro /></SilentErrorBoundary>
      <HeroSection github={github}>
        <h1 className="heading-page">{SITE_NAME}</h1>
      </HeroSection>

      <CraftSection projects={projects} showViewAll />

      <TestimonialsSection />
      <CapabilitiesSection />
      <SilentErrorBoundary><ContactSection /></SilentErrorBoundary>
    </main>
  )
}
