import type { ReactNode } from 'react'
import FloatingNav from '@/components/nav/FloatingNav'
import SilentErrorBoundary from '@/components/errors/SilentErrorBoundary'

// A page that is only a message: the 404 and the error page. The navbar, then
// `title` (heading-error, the light error voice) centred over `children`, the
// way out (TextLink `action` links).
//
// `background` is drawn behind it all (the 404's WebGL). The page then gets
// its own stacking layer (`isolate`), so the background's -z-10 sits above
// the body background instead of behind it.

type MessagePageProps = {
  title: ReactNode
  background?: ReactNode
  children: ReactNode
}

export function MessagePage({ title, background, children }: MessagePageProps) {
  return (
    <main
      id="main-content"
      className={background
        ? 'relative isolate flex items-center justify-center min-h-screen overflow-hidden'
        : 'flex items-center justify-center min-h-screen'}
    >
      {background}

      <SilentErrorBoundary><FloatingNav /></SilentErrorBoundary>

      <div data-hero-text className="flex flex-col items-center gap-6 px-4 py-8 text-center tab:px-10 desk:px-14 xl:px-20">
        <h1 className="heading-error text-text-primary">{title}</h1>
        {children}
      </div>
    </main>
  )
}
