import { BREAKPOINTS } from '@/constants/tokens'

// next/image `sizes` for images in the case-study article column: the cover
// and every body image. Mirrors the column's width at each breakpoint: the
// page gutter (px-4 → tab:px-10 → desk:px-14 → xl:px-20), the 600px column
// cap below tab, and from lg the sidebar (w-75, xl:w-80) plus the gap-14
// beside it. From xl the article caps at max-w-page (1440px), so the column
// stops at 1064px. Keep in step with src/app/craft/[slug]/page.tsx, so retina
// screens don't fetch a bigger candidate than the column shows.
export const ARTICLE_IMAGE_SIZES = [
  `(max-width: ${BREAKPOINTS.TAB - 1}px) min(100vw - 32px, 600px)`,
  `(max-width: ${BREAKPOINTS.DESK - 1}px) calc(100vw - 80px)`,
  `(max-width: ${BREAKPOINTS.LG - 1}px) calc(100vw - 112px)`,
  `(max-width: ${BREAKPOINTS.XL - 1}px) calc(100vw - 468px)`,
  'min(100vw - 536px, 1064px)',
].join(', ')
