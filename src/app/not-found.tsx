import type { Metadata } from 'next'
import Link from 'next/link'
import FloatingNav from '@/components/nav/FloatingNav'
import SilentErrorBoundary from '@/components/errors/SilentErrorBoundary'
import NotFoundPasswordBg from '@/components/backgrounds/NotFoundPasswordBg'
import { SITE_NAME } from '@/constants/site'
import { TextLink } from '@/components/ui/TextLink'

export const metadata: Metadata = {
  title: `404 — Page not found | ${SITE_NAME}`,
  description: 'The page you tried to reach does not exist. Head back to the homepage.',
  robots: { index: false },
}

export default function NotFound() {
  return (
    // isolate gives the page its own stacking layer, so NotFoundPasswordBg's
    // -z-10 sits above the body background instead of behind it.
    <main id="main-content" className="relative isolate flex items-center justify-center min-h-screen overflow-hidden">
      <NotFoundPasswordBg />

      <SilentErrorBoundary><FloatingNav /></SilentErrorBoundary>

      <div className="flex flex-col items-center gap-6 px-4 py-8 text-center tab:px-10 desk:px-14 xl:px-20">
        <h1 className="heading-error text-text-primary">
          This page faded into the digital ether.<br />
          Hit the homepage and keep exploring.
        </h1>
        <TextLink as={Link} href="/" variant="action">
          Back home
        </TextLink>
      </div>
    </main>
  )
}
