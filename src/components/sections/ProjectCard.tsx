'use client'

import { memo, useSyncExternalStore, type SyntheticEvent } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { m, type Variants } from 'motion/react'
import type { SanityImageObject } from '@sanity/image-url'
import { urlFor } from '@/sanity/lib/image'
import { EASE_OUT } from '@/constants/animations'
import { BREAKPOINTS, FINE_POINTER_QUERY, MASK_BLACK } from '@/constants/tokens'

const MotionLink = m.create(Link)

const CARD_IMAGE_SIZES = `(max-width: ${BREAKPOINTS.MOBILE - 1}px) 100vw, 50vw`

// A Sanity image with the lqip placeholder string projected by the GROQ query.
type CardImage = SanityImageObject & { lqip?: string }

export interface ProjectCardData {
  _id: string
  slug: { current: string }
  title: string
  description: string
  tags?: string[]
  cardImageDefault?: CardImage
  cardImageHover?: CardImage
}

const K = MASK_BLACK
const BLUR_LAYERS = [
  { blur: 0.5, mask: `linear-gradient(transparent 0%,${K} 12.5%,${K} 25%,transparent 37.5%)` },
  { blur: 1,   mask: `linear-gradient(transparent 12.5%,${K} 25%,${K} 37.5%,transparent 50%)` },
  { blur: 2,   mask: `linear-gradient(transparent 25%,${K} 37.5%,${K} 50%,transparent 62.5%)` },
  { blur: 4,   mask: `linear-gradient(transparent 37.5%,${K} 50%,${K} 62.5%,transparent 75%)` },
  { blur: 8,   mask: `linear-gradient(transparent 50%,${K} 62.5%,${K} 75%,transparent 87.5%)` },
  { blur: 16,  mask: `linear-gradient(transparent 62.5%,${K} 75%,${K} 87.5%,${K} 100%)` },
  { blur: 32,  mask: `linear-gradient(transparent 75%,${K} 87.5%,${K} 100%)` },
].map(({ blur, mask }) => ({
  blur,
  style: {
    backdropFilter:       `blur(${blur}px)`,
    WebkitBackdropFilter: `blur(${blur}px)`,
    maskImage:            mask,
    WebkitMaskImage:      mask,
  },
}))

const overlayVariants: Variants = {
  rest:  { opacity: 0 },
  hover: { opacity: 1, transition: { duration: 0.2, ease: EASE_OUT } },
}

const contentVariants: Variants = {
  rest:  { opacity: 0, y: 12 },
  hover: { opacity: 1, y: 0, transition: { duration: 0.2, ease: EASE_OUT, delay: 0.1 } },
}

const hoverImgVariants: Variants = {
  rest:  { opacity: 0 },
  hover: { opacity: 1, transition: { duration: 0.3, ease: EASE_OUT } },
}

const imgUrl = (source: CardImage) => urlFor(source).width(800).auto('format').url()
const onImgError = (e: SyntheticEvent<HTMLImageElement>) => { e.currentTarget.style.display = 'none' }

// Subscribe to FINE_POINTER_QUERY (the `mouse:` variant's test) via
// useSyncExternalStore, so isTouch stays in sync without a setState-in-effect
// cascade. SSR snapshot is false so server output matches the mouse default.
const subscribePointer = (cb: () => void): (() => void) => {
  const mql = window.matchMedia(FINE_POINTER_QUERY)
  mql.addEventListener('change', cb)
  return () => mql.removeEventListener('change', cb)
}
const getTouchSnapshot       = () => !window.matchMedia(FINE_POINTER_QUERY).matches
const getTouchServerSnapshot = () => false

// Single CSS-responsive card — no JS layout branching, no hydration CLS.
// Mouse or trackpad from tab (730px) up (`tab:mouse:`): plain image, all info
// revealed on hover or keyboard focus with the blur overlay.
// Everything else, phones and touch tablets alike: image with tags inside +
// title/subtitle below, slight tap scale. Touch has no hover, so a tablet
// gets the phone layout whatever its width.
//
// whileTap is gated by isTouch so mouse clicks never trigger the scale —
// only touch devices get the press-down feedback.
const ProjectCard = memo(function ProjectCard({ project, priority }: { project: ProjectCardData; priority: boolean }) {
  const isTouch = useSyncExternalStore(subscribePointer, getTouchSnapshot, getTouchServerSnapshot)

  return (
    <MotionLink
      href={`/craft/${project.slug.current}`}
      initial="rest"
      whileHover="hover"
      // Keyboard focus reveals the same overlay as hover, so sighted keyboard
      // users get the title/description that mouse users see on hover.
      whileFocus="hover"
      whileTap={isTouch ? { scale: 0.97 } : undefined}
      transition={{ duration: 0.15, ease: EASE_OUT }}
      className="block no-underline touch-manipulation"
      data-cursor-label="View project"
    >
      {/* ── Image + overlay container ── */}
      <div className="relative aspect-[16/10] w-full">

        {/* Image wrapper */}
        <div className="absolute inset-0 rounded-glass overflow-hidden">
          {/* Default image */}
          {project.cardImageDefault && (
            <Image
              src={imgUrl(project.cardImageDefault)}
              alt={project.title}
              fill
              sizes={CARD_IMAGE_SIZES}
              // Above-the-fold cards (priorityCount on /craft) load now, at high
              // priority. Not `preload`: on two columns either card can be the LCP.
              loading={priority ? 'eager' : undefined}
              fetchPriority={priority ? 'high' : undefined}
              className="project-card__img"
              placeholder={project.cardImageDefault.lqip ? 'blur' : 'empty'}
              blurDataURL={project.cardImageDefault.lqip}
              onError={onImgError}
            />
          )}

          {/* Hover image — mouse or trackpad only */}
          {project.cardImageHover && (
            <m.div variants={hoverImgVariants} className="absolute inset-0 hidden tab:mouse:block">
              <Image
                src={imgUrl(project.cardImageHover)}
                alt=""
                aria-hidden="true"
                fill
                loading="lazy"
                sizes={CARD_IMAGE_SIZES}
                className="project-card__img"
                placeholder={project.cardImageHover.lqip ? 'blur' : 'empty'}
                blurDataURL={project.cardImageHover.lqip}
                onError={onImgError}
              />
            </m.div>
          )}
        </div>

        {/* Mouse: blur/scrim overlay — sibling of image, never scaled */}
        <div className="hidden tab:mouse:block absolute inset-0 rounded-glass overflow-hidden pointer-events-none">
          <m.div className="project-card__blur" aria-hidden="true" variants={overlayVariants}>
            {BLUR_LAYERS.map((layer) => (
              <div key={layer.blur} className="project-card__blur-layer" style={layer.style} />
            ))}
          </m.div>
          <m.div className="project-card__scrim" variants={overlayVariants} />
          <m.div className="project-card__content" variants={contentVariants}>
            {/* role="list" re-declared: Safari+VoiceOver drops the implicit list role when list-style is removed. */}
            {/* react-doctor-disable-next-line react-doctor/no-redundant-roles */}
            <ul className="project-card__tags" role="list">
              {project.tags?.map((tag) => (
                <li key={tag} className="project-card__tag text-caption">{tag}</li>
              ))}
            </ul>
            <div className="project-card__text">
              <h3 className="project-card__title heading-2">{project.title}</h3>
              <p className="project-card__subtitle text-md">{project.description}</p>
            </div>
          </m.div>
        </div>

        {/* Touch / narrow: tags pinned inside image at bottom — hidden with a mouse from tab up */}
        {/* role="list" re-declared: Safari+VoiceOver drops the implicit list role when list-style is removed. */}
        {/* react-doctor-disable-next-line react-doctor/no-redundant-roles */}
        <ul className="tab:mouse:hidden absolute bottom-3 left-3 right-3 z-[2] flex flex-wrap gap-1.5" role="list">
          {project.tags?.map((tag) => (
            <li key={tag} className="project-card__tag text-caption">{tag}</li>
          ))}
        </ul>

        {/* Edge ring — top sibling so the 1px outline paints above the image.
            (An outline on the image wrapper sits under the absolutely-positioned
            <Image> fills and never shows.) Traces the same rounded-glass edge. */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-glass img-outline z-[4]" />

      </div>

      {/* ── Touch / narrow: title + subtitle below image — hidden with a mouse from tab up ── */}
      <div className="tab:mouse:hidden pt-2.5 px-1 flex flex-col gap-2">
        <h3 className="project-card__title heading-2">{project.title}</h3>
        <p className="project-card__subtitle text-md">{project.description}</p>
      </div>

    </MotionLink>
  )
})

export default ProjectCard
