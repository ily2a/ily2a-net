'use client'

import { Analytics } from '@vercel/analytics/next'
import { dropStudioEvents } from '@/lib/studio'

// Client wrapper so beforeSend (a function) can be passed: Studio page views
// are dropped, as in SpeedInsightsWrapper.
export default function AnalyticsWrapper() {
  return <Analytics beforeSend={dropStudioEvents} />
}
