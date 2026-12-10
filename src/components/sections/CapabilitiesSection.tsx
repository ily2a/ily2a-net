'use client'

import { useState, useCallback, type PointerEvent, type ReactNode, type TouchEvent } from 'react'
import { m } from 'motion/react'
import Image from 'next/image'
import { EASE_OUT, STAGGER_PARENT, STAGGER_CHILD, VIEWPORT_ONCE } from '@/constants/animations'
import { useSpotlight } from '@/hooks/useSpotlight'
import { GlassCard } from '@/components/effects/Glass'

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

function SpotlightCard({ children }: { children?: ReactNode }) {
  // Reuse useSpotlight: it caches the element rect (ResizeObserver + scroll/resize)
  // so the RAF callback stays layout-read-free, and writes --mx/--my onto the card.
  // The gradient child inherits those custom properties.
  const { ref, onMouseMove } = useSpotlight()
  const [opacity, setOpacity] = useState(0)

  // Hover is mouse/trackpad only. Pointer events say which input it was; the
  // mouse events a tap also fires don't, and turned the glow back on after the
  // finger lifted, leaving it stuck until the next tap elsewhere.
  const handlePointerEnter = useCallback((e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'touch') setOpacity(1)
  }, [])
  const handlePointerLeave = useCallback((e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'touch') setOpacity(0)
  }, [])

  // Touch has no hover; set the spotlight position once from the touch point.
  // e.currentTarget is the card, so no extra ref is needed.
  const handleTouchStart = useCallback((e: TouchEvent<HTMLDivElement>) => {
    const el    = e.currentTarget
    const rect  = el.getBoundingClientRect()
    const touch = e.touches[0]
    if (!touch) return
    el.style.setProperty('--mx', `${touch.clientX - rect.left}px`)
    el.style.setProperty('--my', `${touch.clientY - rect.top}px`)
    setOpacity(1)
  }, [])
  const handleTouchEnd = useCallback(() => setOpacity(0), [])

  return (
    <GlassCard
      ref={ref}
      grid
      // min-h-min: overflow-hidden would otherwise let CSS Grid shrink this
      // below its content (Skills wraps taller than Tools) and clip the tags.
      className="min-h-min"
      onMouseMove={onMouseMove}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <m.div
        className="cap-card__spotlight"
        initial={{ opacity: 0 }}
        animate={{ opacity }}
        transition={{ duration: 0.3, ease: EASE_OUT }}
        style={{ background: 'radial-gradient(circle at var(--mx, 50%) var(--my, 50%), var(--color-brand-glow), var(--color-clear) 80%)' }}
      />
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

// Outlined tag shared by the card tags, skills and tools.
const TAG_PILL = 'inline-flex items-center px-3 py-1.25 border border-tag-border rounded-chip text-tag text-text-primary'

function Tags({ items }: { items: string[] }) {
  return (
    // role="list" re-declared: Safari+VoiceOver drops the implicit list role when list-style is removed.
    // react-doctor-disable-next-line react-doctor/no-redundant-roles
    <ul className="flex flex-wrap gap-2" role="list">
      {items.map((item) => (
        <li key={item} className={TAG_PILL}>
          {item}
        </li>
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
        <h3 className="heading-sub text-text-primary">{title}</h3>
      </div>
      <hr className={`h-1.5 border-0 rounded-full bg-linear-to-r ${divider} to-clear`} aria-hidden="true" />
    </div>
  )
}

export default function CapabilitiesSection() {
  return (
    <section id="capabilities" tabIndex={-1} className="w-full flex justify-center px-4 py-7 tab:px-10 tab:py-8 desk:px-14 desk:py-10 xl:px-20">
      <div className="w-full max-w-column flex flex-col gap-5 tab:gap-8 tab:max-w-none xl:max-w-page">

        {/* ── Header ── */}
        <div className="flex flex-col gap-2">
          <h2 className="heading-section text-text-primary">Capabilities</h2>
          <p className="text-md text-text-secondary">
            End-to-end product design with the technical range to build what I design.
          </p>
        </div>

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
                  <p className="text-body-card text-brand">{card.description}</p>
                  <Tags items={card.tags} />
                </SpotlightCard>
              </m.div>
            ))}
          </m.div>

          {/* ── Skills + Tools ── */}
          <m.div
            className="grid grid-cols-1 gap-3 mobile:grid-cols-[2fr_1fr]"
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
                      <p className="inline-flex items-center w-13 shrink-0 px-3 py-1.25 text-skill-label text-brand">{group.label}</p>
                      <Tags items={group.items} />
                    </div>
                  ))}
                </div>
              </SpotlightCard>
            </m.div>

            <m.div variants={STAGGER_CHILD}>
              <SpotlightCard>
                <CardHeader icon="/capabilities-icons/brain.png" title="Tools" divider="from-divider-mid-1 via-divider-mid-2" />
                <p className="text-body-card text-brand">The stack I work in daily</p>
                {/* role="list" re-declared: Safari+VoiceOver drops the implicit list role when list-style is removed. */}
                {/* react-doctor-disable-next-line react-doctor/no-redundant-roles */}
                <ul className="flex flex-wrap gap-2" role="list">
                  {TOOLS.map((tool) => (
                    <li key={tool.name} className={`${TAG_PILL} gap-1.5`}>
                      <Image src={tool.logo} alt="" aria-hidden="true" width={16} height={16} sizes="16px" className="size-4 object-contain shrink-0" />
                      {tool.name}
                    </li>
                  ))}
                </ul>
              </SpotlightCard>
            </m.div>
          </m.div>

        </div>
      </div>
    </section>
  )
}
