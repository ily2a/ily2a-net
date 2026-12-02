'use client'

import { SpeedInsights } from '@vercel/speed-insights/next'
import { dropStudioEvents } from '@/lib/studio'

// Client wrapper so beforeSend (a function) can be passed: Studio routes are
// dropped from reporting, as in AnalyticsWrapper.
export default function SpeedInsightsWrapper() {
  return <SpeedInsights beforeSend={dropStudioEvents} />
}
