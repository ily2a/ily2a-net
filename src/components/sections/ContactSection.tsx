'use client'

import type { ReactNode } from 'react'
import { m } from 'motion/react'
import dynamic from 'next/dynamic'
import BookingButton from '@/components/booking/BookingButton'
import SocialLinkButton from '@/components/buttons/SocialLinkButton'
import CopyEmailButton from '@/components/buttons/CopyEmailButton'
import TestimonialsBg from '@/components/backgrounds/TestimonialsBg'
import { GlassCard } from '@/components/effects/Glass'
import { Section, SectionHeader } from '@/components/sections/Section'
import { fadeUp } from '@/constants/animations'
import { CONTACT_BG } from '@/constants/tokens'
import { EMAIL, GITHUB_HANDLE, GITHUB_URL, LINKEDIN_HANDLE, LINKEDIN_URL, X_HANDLE, X_URL } from '@/constants/site'

const ContactBg = dynamic(() => import('@/components/backgrounds/ContactBg'), { ssr: false })

function DetailRow({ label, children, action }: { label: string; children: ReactNode; action: ReactNode }) {
  return (
    <div className="flex flex-col pb-1 border-b border-glass-border last:border-b-0">
      <span className="text-caption text-text-secondary">{label}</span>
      <div className="flex items-center justify-between gap-3">
        {children}
        {action}
      </div>
    </div>
  )
}

export default function ContactSection() {
  return (
    <Section
      id="contact"
      tabIndex={-1}
      clearNav
      // The WebGL veil shared with Testimonials, dimmed.
      background={(
        <div className="absolute inset-0 opacity-35">
          <TestimonialsBg />
        </div>
      )}
    >

      {/* ── Full-width header ── */}
      <SectionHeader
        as={m.div}
        {...fadeUp(0)}
        title="Contact"
        description="Open to Design Engineer roles and contract work. Remote, worldwide."
      />

      {/* ── Contact card ── */}
      <GlassCard
        as={m.div}
        className="relative flex flex-col gap-10 p-6 tab:p-10 desk:flex-row desk:items-center desk:justify-between desk:p-14 overflow-hidden"
        {...fadeUp(0.1)}
      >
        <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
          <ContactBg colorStops={CONTACT_BG}amplitude={1.2} blend={0.6} speed={0.5} />
        </div>

        {/* Copy + CTAs: stacked full width until desk, side by side from there */}
        <div className="relative flex flex-col gap-8 desk:max-w-155">
          <p className="heading-page text-text-primary">Bring the problem everyone&apos;s avoiding.</p>
          <div className="flex flex-col gap-3 desk:flex-row">
            <BookingButton static className="w-full desk:w-auto" />
            <CopyEmailButton email={EMAIL} className="w-full desk:w-auto" />
          </div>
        </div>

        {/* Details */}
        <div className="relative flex flex-col gap-3 w-full desk:w-80 desk:shrink-0">
          <DetailRow label="LinkedIn" action={<SocialLinkButton network="linkedin" />}>
            <a href={LINKEDIN_URL} target="_blank" rel="noopener noreferrer" className="flex-1 self-stretch flex items-center text-body-strong text-text-primary">
              {`@${LINKEDIN_HANDLE}`}
            </a>
          </DetailRow>
          <DetailRow label="GitHub" action={<SocialLinkButton network="github" />}>
            <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer" className="flex-1 self-stretch flex items-center text-body-strong text-text-primary">
              {`@${GITHUB_HANDLE}`}
            </a>
          </DetailRow>
          <DetailRow label="X" action={<SocialLinkButton network="x" />}>
            <a href={X_URL} target="_blank" rel="noopener noreferrer" className="flex-1 self-stretch flex items-center text-body-strong text-text-primary">
              {`@${X_HANDLE}`}
            </a>
          </DetailRow>
        </div>
      </GlassCard>

    </Section>
  )
}
