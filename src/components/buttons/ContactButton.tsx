'use client'

import { useRef, useEffect, type AriaAttributes } from 'react'
import { m, animate, type AnimationPlaybackControls } from 'motion/react'
import { SPRING_SNAP, EASE_OUT } from '@/constants/animations'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'

const LAYER_CLASS = 'absolute inset-0 rounded-control overflow-hidden pointer-events-none'
// Conic start angle at rest and on hover; --ca is only ever set from script, so
// the var() fallback is the rest angle.
const REST_ANGLE  = 62
const HOVER_ANGLE = 224
const GRADIENT    = `conic-gradient(from var(--ca, ${REST_ANGLE}deg), var(--color-clear) 249deg, var(--color-brand) 249.6deg)`
// The conic edge four times: sharp + blurred glow, each mirrored by rotate-180.
const GRADIENT_LAYERS = ['', 'blur', 'rotate-180', 'blur rotate-180']
const LAYER_VARIANTS   = { rest: { opacity: 0 }, hover: { opacity: 1 } }
const LAYER_TRANSITION = { duration: 0.3, ease: EASE_OUT }

interface ContactButtonProps {
  onClick: () => void
  'aria-current'?: AriaAttributes['aria-current']
}

export default function ContactButton({ onClick, 'aria-current': ariaCurrent }: ContactButtonProps) {
  const buttonRef      = useRef<HTMLButtonElement>(null)
  const animRef        = useRef<AnimationPlaybackControls | null>(null)
  const angleRef       = useRef(REST_ANGLE)
  const prefersReduced = usePrefersReducedMotion()

  // Cleanup-only effect; animRef is a ref and needs no dependency.
  // react-doctor-disable-next-line react-doctor/exhaustive-deps
  useEffect(() => {
    return () => { animRef.current?.stop() }
  }, [])

  const animateTo = (targetAngle: number) => {
    if (prefersReduced) return
    animRef.current?.stop()
    animRef.current = animate(angleRef.current, targetAngle, {
      duration: 0.3,
      ease: EASE_OUT,
      onUpdate: (v) => {
        angleRef.current = v
        // Write directly to a CSS variable — avoids React re-renders at 60fps
        buttonRef.current?.style.setProperty('--ca', `${v % 360}deg`)
      },
    })
  }

  const handleMouseEnter = () => animateTo(HOVER_ANGLE)
  const handleMouseLeave = () => animateTo(REST_ANGLE)

  return (
    <m.button
      ref={buttonRef}
      onClick={onClick}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      initial="rest"
      whileHover={prefersReduced ? undefined : "hover"}
      whileTap={{ scale: 0.97 }}
      transition={SPRING_SNAP}
      // Visible label span below carries the accessible name — adding aria-label
      // here would override the visible text and drift if either changes.
      aria-current={ariaCurrent}
      className="relative inline-flex items-center justify-center w-26 h-11 rounded-control overflow-visible select-none shrink-0 appearance-none"
    >
      <div className={`${LAYER_CLASS} bg-surface`} />
      {/* Gradient layers fade in on hover via Motion variants */}
      {GRADIENT_LAYERS.map((extra) => (
        <m.div
          key={extra || 'base'}
          variants={LAYER_VARIANTS}
          transition={LAYER_TRANSITION}
          className={extra ? `${LAYER_CLASS} ${extra}` : LAYER_CLASS}
          style={{ background: GRADIENT }}
        />
      ))}
      <div className="absolute inset-px rounded-control-inset bg-linear-to-b from-surface to-background" />
      <span className="btn-label relative z-[1] pointer-events-none text-text-primary">
        Contact
      </span>
    </m.button>
  )
}
