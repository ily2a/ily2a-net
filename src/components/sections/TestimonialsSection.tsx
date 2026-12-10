import Image from 'next/image'
import { TESTIMONIALS } from '@/data/testimonials'
import TestimonialsBg from '@/components/backgrounds/TestimonialsBg'
import { GlassCard } from '@/components/effects/Glass'
import { Section, SectionHeader } from '@/components/sections/Section'

export default function TestimonialsSection() {
  return (
    // The WebGL veil is the section's background.
    <Section id="testimonials" tabIndex={-1} background={<TestimonialsBg />}>
      <SectionHeader
        title="Echoes about me"
        description="While some of my client reviews are NDA-protected (because, you know, top-secret agency white label stuff), I managed to sneak in a few favourites from my previous partners."
      />

      <div className="grid grid-cols-1 gap-3 mobile:grid-cols-2">
        {TESTIMONIALS.map(({ name, role, avatar, quote, wide }) => (
          <GlassCard
            as="article"
            key={name}
            grid
            className={wide ? 'col-span-full' : undefined}
          >
            <div className="flex items-center gap-3">
              <Image
                src={avatar}
                alt={`${name}, ${role}`}
                width={44}
                height={44}
                sizes="44px"
                className="size-11 rounded-full object-cover shrink-0 img-outline"
              />
              <div className="flex flex-col gap-0.5">
                <span className="text-testimonial-name text-text-primary">{name}</span>
                <span className="text-testimonial-role text-text-secondary">{role}</span>
              </div>
            </div>
            <p className="text-body-card text-text-primary">{quote}</p>
          </GlassCard>
        ))}
      </div>
    </Section>
  )
}
