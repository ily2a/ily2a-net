import Image from 'next/image'
import { TESTIMONIALS } from '@/data/testimonials'
import SectionDusk from '@/components/backgrounds/SectionDusk'
import { GlassCard } from '@/components/effects/Glass'
import { Section, SectionHeader } from '@/components/sections/Section'

export default function TestimonialsSection() {
  return (
    // Lines and haze at both ends only set the section apart.
    <Section id="testimonials" tabIndex={-1} background={<SectionDusk closed />}>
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
                <span className="text-testimonial-name text-foreground">{name}</span>
                <span className="text-testimonial-role text-muted-foreground">{role}</span>
              </div>
            </div>
            <p className="text-body-card text-foreground">{quote}</p>
          </GlassCard>
        ))}
      </div>
    </Section>
  )
}
