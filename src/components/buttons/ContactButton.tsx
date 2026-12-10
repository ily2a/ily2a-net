'use client'

import { useRef, useEffect, useState, type AriaAttributes, type MouseEvent } from 'react'
import { m, animate, type AnimationPlaybackControls } from 'motion/react'
import { SPRING_SNAP, EASE_OUT } from '@/constants/animations'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'
import Button from '@/components/buttons/Button'

// The navbar's Contact button, in its two looks:
//   default  the desktop navbar's 104 × 44 pill: a surface fill under a conic
//            brand edge that sweeps round on hover
//   compact  the compact navbar's full-width bar: a `surface` Button with a
//            ripple from the press point (from the centre for Enter / Space)
// Both scale on press and carry the visible "Contact" label as their name.

interface ContactButtonProps {
  onClick: () => void
  'aria-current'?: AriaAttributes['aria-current']
  /** The compact navbar's full-width bar. */
  compact?: boolean
}

export default function ContactButton({ compact = false, ...props }: ContactButtonProps) {
  return compact ? <RippleContact {...props} /> : <EdgeContact {...props} />
}

type LookProps = Omit<ContactButtonProps, 'compact'>

// ── default: the conic edge ─────────────────────────────────────────────────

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

function EdgeContact({ onClick, 'aria-current': ariaCurrent }: LookProps) {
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
    <Button
      ref={buttonRef}
      onClick={onClick}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      initial="rest"
      whileHover={prefersReduced ? undefined : "hover"}
      press="scale"
      transition={SPRING_SNAP}
      // Visible label span below carries the accessible name — adding aria-label
      // here would override the visible text and drift if either changes.
      aria-current={ariaCurrent}
      size="nav"
      className="relative overflow-visible select-none shrink-0 appearance-none"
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
    </Button>
  )
}

// ── compact: the ripple ─────────────────────────────────────────────────────

interface Ripple {
  x: number
  y: number
  size: number
  key: number
}

function RippleContact({ onClick, 'aria-current': ariaCurrent }: LookProps) {
  const [ripples, setRipples] = useState<Ripple[]>([])
  const buttonRef  = useRef<HTMLButtonElement>(null)
  const prefersReduced = usePrefersReducedMotion()

  const triggerRipple = (x: number, y: number) => {
    if (prefersReduced) return
    const button = buttonRef.current
    if (!button) return
    const rect = button.getBoundingClientRect()
    const size = Math.max(rect.width, rect.height)
    const key  = Date.now()
    setRipples((prev) => [...prev, { x: x - rect.left - size / 2, y: y - rect.top - size / 2, size, key }])
  }

  const handleClick = (e: MouseEvent<HTMLButtonElement>) => {
    // e.detail === 0 means a keyboard-synthesized click (Enter/Space), which has
    // no pointer coordinates — ripple from the button center. Letting the native
    // button handle Space (no preventDefault/onKeyDown) keeps activation working;
    // the old keydown handler cancelled Space's click, drawing a ripple but never
    // navigating.
    if (e.detail === 0) {
      const rect = buttonRef.current?.getBoundingClientRect()
      if (rect) triggerRipple(rect.left + rect.width / 2, rect.top + rect.height / 2)
    } else {
      triggerRipple(e.clientX, e.clientY)
    }
    onClick()
  }

  return (
    <Button
      ref={buttonRef}
      onClick={handleClick}
      aria-current={ariaCurrent}
      press="scale"
      size="full"
      variant="surface"
      className="relative overflow-hidden select-none"
    >
      <span className="btn-label relative z-[1] text-text-primary pointer-events-none">
        Contact
      </span>
      <span className="absolute inset-0 pointer-events-none">
        {!prefersReduced && ripples.map((ripple) => (
          <m.span
            key={ripple.key}
            initial={{ scale: 0.4, opacity: 0.35 }}
            animate={{ scale: 4, opacity: 0 }}
            transition={{ duration: 0.3, ease: EASE_OUT }}
            onAnimationComplete={() => setRipples((prev) => prev.filter((r) => r.key !== ripple.key))}
            className="absolute rounded-full bg-ripple"
            style={{
              width: `${ripple.size}px`,
              height: `${ripple.size}px`,
              top: `${ripple.y}px`,
              left: `${ripple.x}px`,
            }}
          />
        ))}
      </span>
    </Button>
  )
}
