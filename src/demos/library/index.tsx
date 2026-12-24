'use client'

import { useState } from 'react'
import { LIBRARY_ORIGIN } from '@/constants/site'

// The component library's own demo pages (src/app/embed in its repo), in a
// frame: the real components, always the released version, and none of what
// they're built on in this site's bundle. next.config.ts allows the frame.
function libraryDemo(page: string, title: string) {
  return function LibraryDemo() {
    const [loaded, setLoaded] = useState(false)
    return (
      <>
        {!loaded && <div className="skeleton absolute inset-0" />}
        {/* The page is ours and needs its scripts; the frame's own origin keeps it apart from this one. */}
        {/* react-doctor-disable-next-line react-doctor/iframe-missing-sandbox */}
        <iframe
          src={`${LIBRARY_ORIGIN}/embed/${page}`}
          title={title}
          sandbox="allow-scripts allow-same-origin"
          onLoad={() => setLoaded(true)}
          className="absolute inset-0 size-full border-0"
        />
      </>
    )
  }
}

export const LibraryTheme = libraryDemo('theme', 'Pick a colour and the components take it')
export const LibraryBlueprint = libraryDemo('blueprint', 'Components that draw themselves, then turn real')
export const LibraryBackgrounds = libraryDemo('backgrounds', 'The nine moving backgrounds')
export const LibraryIos = libraryDemo('ios', 'Four SwiftUI components, recorded')
