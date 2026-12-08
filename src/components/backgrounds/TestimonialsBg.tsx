'use client'

import dynamic from 'next/dynamic'

const TestimonialsVeil = dynamic(() => import('@/components/backgrounds/TestimonialsVeil'), {
  ssr: false,
  loading: () => (
    <div className="absolute inset-0 bg-linear-to-br from-background via-veil-1 to-veil-3" />
  ),
})

export default function TestimonialsBg() {
  return (
    <div aria-hidden="true" className="absolute inset-0 z-0">
      <TestimonialsVeil
        speed={0.3}
        warpAmount={0.6}
        noiseIntensity={0.025}
        resolutionScale={0.6}
      />
      <div className="absolute inset-0 bg-linear-to-br from-veil-1 via-veil-2 to-veil-3 mix-blend-color" />
      <div className="absolute inset-0 bg-background opacity-30" />
    </div>
  )
}
