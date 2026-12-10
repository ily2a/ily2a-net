import SanityImage from '@/sanity/lib/SanityImage'
import { ARTICLE_IMAGE_SIZES } from '@/constants/layout'

// A case-study image: the cover, and every image in the body. It fills the
// article column at its own ratio, with the image radius and outline, and
// shows Sanity's LQIP blurred until it loads. `width` and `height` only
// reserve that ratio (pass displayHeightFor's height, crop-aware, so the page
// doesn't shift); ARTICLE_IMAGE_SIZES picks the width that's fetched.
// `preload` for the cover, the page's largest paint.

type ArticleImageProps = {
  src: string
  alt: string
  width: number
  height: number
  lqip?: string
  preload?: boolean
}

export function ArticleImage({ lqip, ...props }: ArticleImageProps) {
  return (
    <SanityImage
      {...props}
      sizes={ARTICLE_IMAGE_SIZES}
      className="w-full h-auto rounded-image block img-outline"
      placeholder={lqip ? 'blur' : 'empty'}
      blurDataURL={lqip}
    />
  )
}
