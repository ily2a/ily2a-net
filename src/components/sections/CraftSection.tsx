'use client'

import type { ElementType } from 'react'
import Link from 'next/link'
import { m } from 'motion/react'
import ProjectCard, { type ProjectCardData } from '@/components/sections/ProjectCard'
import ViewAllProjectsButton from '@/components/buttons/ViewAllProjectsButton'
import { Section, SectionHeader } from '@/components/sections/Section'
import { CRAFT_DESCRIPTION } from '@/constants/site'
import { SPRING_SNAP, STAGGER_PARENT, STAGGER_CHILD, VIEWPORT_ONCE } from '@/constants/animations'

const MotionLink = m.create(Link)

interface CraftSectionProps {
  projects: ProjectCardData[]
  headingAs?: ElementType
  showViewAll?: boolean
  navOffset?: boolean
  // How many leading card images to fetch with priority. Defaults to 0: on the
  // home page the grid sits below an h-screen hero, so eagerly preloading those
  // images just contends with fonts/JS/hero for bandwidth. The /craft page (cards
  // above the fold) passes 2.
  priorityCount?: number
}

export default function CraftSection({
  projects,
  headingAs = 'h2',
  showViewAll = false,
  navOffset = false,
  priorityCount = 0,
}: CraftSectionProps) {
  return (
    <Section id="work" tabIndex={-1} className={navOffset ? 'pt-15' : undefined}>
      <SectionHeader
        title="Craft"
        headingAs={headingAs}
        description={CRAFT_DESCRIPTION}
        action={showViewAll ? (
          <>
            <div className="tab:hidden">
              <MotionLink
                href="/craft"
                className="inline-flex items-center h-9 px-1.5 link-label no-underline"
                animate={{ color: 'var(--color-text-primary)' }}
                whileHover={{ color: 'var(--color-brand)' }}
                whileTap={{ color: 'var(--color-brand)' }}
                transition={SPRING_SNAP}
              >View all projects</MotionLink>
            </div>
            <div className="hidden tab:block">
              <ViewAllProjectsButton />
            </div>
          </>
        ) : null}
      />
      <m.div
        className="grid grid-cols-1 gap-4 mobile:grid-cols-2"
        variants={STAGGER_PARENT}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT_ONCE}
      >
        {projects.map((project, i) => (
          <m.div key={project._id} variants={STAGGER_CHILD}>
            <ProjectCard project={project} priority={i < priorityCount} />
          </m.div>
        ))}
      </m.div>
    </Section>
  )
}
