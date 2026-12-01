'use client'

import type { RefObject } from 'react'
import { m, AnimatePresence } from 'motion/react'
import CloseButton from '@/components/buttons/CloseButton'
import { SPRING_SNAP } from '@/constants/animations'
import { CAL_BOOKING_URL, SITE_NAME } from '@/constants/site'

// The iframe loads the embed view of the booking page; the error fallback
// links to the full page.
const CAL_EMBED_URL = `${CAL_BOOKING_URL}?embed=true`
const DIALOG_TITLE  = `Book a call with ${SITE_NAME}`

const FRAME_CLASS =
  'bg-transparent border border-brand rounded-pill overflow-hidden backdrop-blur-[8px]'

interface BookingDialogProps {
  open: boolean
  onClose: () => void
  isMobile: boolean
  isNarrowLayout: boolean
  frameRef: RefObject<HTMLDivElement | null>
  closeButtonRef: RefObject<HTMLButtonElement | null>
  iframeRef: RefObject<HTMLIFrameElement | null>
  iframeKey: number
  iframeLoaded: boolean
  iframeError: boolean
  iframeHeight: number
  onIframeLoad: () => void
  onIframeError: () => void
}

/**
 * Presentational booking dialog: backdrop, framed card, spinner / error
 * fallback, and the Cal.com iframe. All open/close orchestration, focus
 * management, scroll-locking and Cal.com lifecycle live in BookingButton and
 * are wired in through props — this component only renders.
 */
export default function BookingDialog({
  open,
  onClose,
  isMobile,
  isNarrowLayout,
  frameRef,
  closeButtonRef,
  iframeRef,
  iframeKey,
  iframeLoaded,
  iframeError,
  iframeHeight,
  onIframeLoad,
  onIframeError,
}: BookingDialogProps) {
  // Frame geometry per viewport band. The band comes from JS (BookingButton's
  // isMobile / isNarrowLayout), so the classes are picked here, not by
  // breakpoint variants. dvh, not vh: on mobile, 100vh includes the area behind
  // the collapsible browser chrome, which clipped the dialog's bottom edge
  // while the URL bar was visible. dvh tracks the actual visible viewport.
  const frameGeometry = isNarrowLayout
    ? `relative w-full max-w-[860px] max-h-[800px] ${isMobile ? 'h-[calc(100dvh-40px)]' : 'h-[calc(100dvh-80px)]'}`
    : 'absolute inset-y-16 inset-x-40'

  return (
    <AnimatePresence>
      {open && (
        <m.div
          key="backdrop"
          onClick={onClose}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={SPRING_SNAP}
          // Keep a space after every class: a class written right against ${
          // isn't seen by Tailwind's scanner, so it would never be generated.
          className={`fixed inset-0 z-[9999] bg-surface-blur backdrop-blur-[4px] overscroll-none ${
            isNarrowLayout ? `flex items-center justify-center ${isMobile ? 'p-5' : 'p-10'}` : ''
          }`}
        >
          <m.div
            key="frame"
            ref={frameRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="booking-dialog-title"
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={SPRING_SNAP}
            className={`${FRAME_CLASS} ${frameGeometry}`}
          >
            <h2 id="booking-dialog-title" className="sr-only">{DIALOG_TITLE}</h2>
            <div className={`absolute top-4 z-10 ${isMobile ? 'right-4' : 'left-4'}`}>
              <CloseButton ref={closeButtonRef} onClick={onClose} />
            </div>

            {/* Spinner shown while iframe loads */}
            {!iframeLoaded && !iframeError && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div role="status" aria-label="Loading calendar" className="booking-spinner" />
              </div>
            )}

            {/* SR-only completion announcement — the spinner gives a
                "loading" hint but doesn't fire a "ready" message when it
                disappears. Screen-reader users would otherwise wait silently. */}
            <div className="sr-only" aria-live="polite">
              {iframeLoaded && !iframeError ? 'Calendar ready' : ''}
            </div>

            {/* Fallback shown if the iframe fails to load or times out — gives
                the user a way out instead of an indefinite spinner. */}
            {iframeError && (
              <div role="alert" className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center text-text-primary">
                <p className="text-notice">The calendar couldn&apos;t load.</p>
                <a
                  href={CAL_BOOKING_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-label underline text-brand"
                >
                  Open it in a new tab
                </a>
              </div>
            )}

            {/* allow-same-origin is required by Cal.com for auth/cookie access.
                Mobile/tablet: scrollable wrapper + dynamic height from Cal.com postMessages.
                Desktop: iframe fills container, overflow:hidden clips the footer bar. */}
            {!iframeError && (isNarrowLayout ? (
              <div className="h-full overflow-y-auto touch-pan-y">
                {/* sandbox is set below; allow-same-origin+scripts is required for Cal.com auth/cookies. */}
                {/* react-doctor-disable-next-line react-doctor/iframe-missing-sandbox */}
                <iframe
                  key={iframeKey}
                  ref={iframeRef}
                  src={CAL_EMBED_URL}
                  title={DIALOG_TITLE}
                  width="100%"
                  height={iframeHeight}
                  sandbox="allow-same-origin allow-scripts allow-popups allow-forms"
                  onLoad={onIframeLoad}
                  onError={onIframeError}
                  className="block border-0 w-full"
                />
              </div>
            ) : (
              // sandbox is set below; allow-same-origin+scripts is required for Cal.com auth/cookies.
              // react-doctor-disable-next-line react-doctor/iframe-missing-sandbox
              <iframe
                key={iframeKey}
                ref={iframeRef}
                src={CAL_EMBED_URL}
                title={DIALOG_TITLE}
                width="100%"
                sandbox="allow-same-origin allow-scripts allow-popups allow-forms"
                onLoad={onIframeLoad}
                onError={onIframeError}
                className="block border-0 w-full h-[calc(100%+80px)]"
              />
            ))}
          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  )
}
