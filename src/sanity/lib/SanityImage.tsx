'use client'

import Image, { type ImageLoader, type ImageProps } from 'next/image'

// next/image with Sanity's image CDN as the loader. Sanity resizes from the
// original upload, so every srcset width is a real rendition and images stay
// sharp on 2x/3x screens. Before, next/image re-encoded one pre-sized file,
// and it never enlarges, so that width capped every candidate. fit=max never
// upscales past the (cropped) original. `src` is urlFor(image).url(), which
// carries the Studio crop as `rect`.
// A client component because a loader is a function, and server components
// can't pass one as a prop.
const sanityLoader: ImageLoader = ({ src, width, quality }) => {
  const url = new URL(src)
  url.searchParams.set('w', String(width))
  url.searchParams.set('q', String(quality ?? 75))
  url.searchParams.set('fit', 'max')
  url.searchParams.set('auto', 'format')
  return url.href
}

export default function SanityImage({ alt, ...props }: Omit<ImageProps, 'loader'>) {
  return <Image alt={alt} {...props} loader={sanityLoader} />
}
