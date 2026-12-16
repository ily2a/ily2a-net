'use client'

import type { ReactNode } from 'react'
import { m } from 'motion/react'
import Image from 'next/image'
import { STAGGER_PARENT, STAGGER_CHILD, VIEWPORT_ONCE } from '@/constants/animations'
import { GlassCard } from '@/components/effects/Glass'
import { Tag } from '@/components/ui/Tag'
import { Section, SectionHeader } from '@/components/sections/Section'

const CARDS = [
  {
    title: 'Product Design',
    icon: '/capabilities-icons/cube.png',
    description: 'Discovery to shipped product. Complex flows, scalable systems.',
    divider: 'from-divider-light-1 via-divider-light-2',
    tags: ['Mobile & Web Apps', 'SaaS', 'Design Systems', 'Complex Flows', 'End-to-end'],
  },
  {
    title: 'Design Engineering',
    icon: '/capabilities-icons/drop.png',
    description: 'I close the gap between design and code. Zero handoff friction.',
    divider: 'from-divider-deep-1 via-divider-deep-2',
    tags: ['Figma-to-code', 'Coded Prototypes', 'Motion & Interaction', 'Production UI'],
  },
]

const SKILL_GROUPS = [
  {
    label: 'Design',
    items: ['Product Discovery & Strategy', 'Systems Thinking', 'High-fi Prototypes', 'Interaction Design'],
  },
  {
    label: 'Code',
    items: ['React', 'React Native', 'TypeScript', 'Component Architecture'],
  },
]

// The capability cards: glass with the brand glow (GlassCard's spotlight).
function SpotlightCard({ children }: { children?: ReactNode }) {
  return (
    // min-h-min: overflow-hidden would otherwise let CSS Grid shrink this
    // below its content (Skills wraps taller than Tools) and clip the tags.
    <GlassCard grid spotlight className="min-h-min">
      {children}
    </GlassCard>
  )
}

const TOOLS = [
  { name: 'Figma',  logo: '/logos/figma.svg'  },
  { name: 'Build',  logo: '/logos/cursor.svg' },
  { name: 'Spline', logo: '/logos/spline.svg' },
  { name: 'Rive',   logo: '/logos/rive.svg'   },
]

function Tags({ items }: { items: string[] }) {
  return (
    // role="list" re-declared: Safari+VoiceOver drops the implicit list role when list-style is removed.
    // react-doctor-disable-next-line react-doctor/no-redundant-roles
    <ul className="flex flex-wrap gap-2" role="list">
      {items.map((item) => (
        <Tag as="li" key={item} variant="outline">
          {item}
        </Tag>
      ))}
    </ul>
  )
}

// Icon, title and gradient divider bar at the top of every capability card.
function CardHeader({ icon, title, divider }: { icon: string; title: string; divider: string }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <Image src={icon} alt="" aria-hidden="true" width={40} height={40} sizes="40px" className="size-10 object-contain shrink-0" />
        <h3 className="heading-sub text-foreground">{title}</h3>
      </div>
      <hr className={`h-1.5 border-0 rounded-full bg-linear-to-r ${divider} to-clear`} aria-hidden="true" />
    </div>
  )
}

export default function CapabilitiesSection() {
  return (
    <Section id="capabilities" tabIndex={-1}>

      {/* ── Header ── */}
      <SectionHeader
        title="Capabilities"
        description="End-to-end product design with the technical range to build what I design."
      />

      {/* ── Cards ── */}
      <div className="flex flex-col gap-3">

        {/* ── Service cards ── */}
        <m.div
          className="grid grid-cols-1 gap-3 mobile:grid-cols-2"
          variants={STAGGER_PARENT}
          initial="hidden"
          whileInView="show"
          viewport={VIEWPORT_ONCE}
        >
          {CARDS.map((card) => (
            <m.div key={card.title} variants={STAGGER_CHILD}>
              <SpotlightCard>
                <CardHeader icon={card.icon} title={card.title} divider={card.divider} />
                <p className="text-body-card text-primary">{card.description}</p>
                <Tags items={card.tags} />
              </SpotlightCard>
            </m.div>
          ))}
        </m.div>

        {/* ── Skills + Tools ── */}
        <m.div
          className="grid grid-cols-1 gap-3 mobile:grid-cols-capabilities"
          variants={STAGGER_PARENT}
          initial="hidden"
          whileInView="show"
          viewport={VIEWPORT_ONCE}
        >
          <m.div variants={STAGGER_CHILD}>
            <SpotlightCard>
              <CardHeader icon="/capabilities-icons/arrow.png" title="Skills" divider="from-divider-light-1 via-divider-light-2" />
              <div className="flex flex-col gap-3">
                {SKILL_GROUPS.map((group) => (
                  <div key={group.label} className="flex flex-row items-start gap-4">
                    <p className="inline-flex items-center w-13 shrink-0 px-3 py-1.25 text-skill-label text-primary">{group.label}</p>
                    <Tags items={group.items} />
                  </div>
                ))}
              </div>
            </SpotlightCard>
          </m.div>

          <m.div variants={STAGGER_CHILD}>
            <SpotlightCard>
              <CardHeader icon="/capabilities-icons/brain.png" title="Tools" divider="from-divider-mid-1 via-divider-mid-2" />
              <p className="text-body-card text-primary">The stack I work in daily</p>
              {/* role="list" re-declared: Safari+VoiceOver drops the implicit list role when list-style is removed. */}
              {/* react-doctor-disable-next-line react-doctor/no-redundant-roles */}
              <ul className="flex flex-wrap gap-2" role="list">
                {TOOLS.map((tool) => (
                  <Tag as="li" key={tool.name} variant="outline" className="gap-1.5">
                    <Image src={tool.logo} alt="" aria-hidden="true" width={16} height={16} sizes="16px" className="size-4 object-contain shrink-0" />
                    {tool.name}
                  </Tag>
                ))}
              </ul>
            </SpotlightCard>
          </m.div>
        </m.div>

      </div>
    </Section>
  )
}
