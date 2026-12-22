'use client'

import { useState, useRef, useEffect, type ChangeEventHandler, type ReactNode, type RefObject } from 'react'
import { m } from 'motion/react'
import { FIELD_LABEL_SCALE, FIELD_MORPH } from '@/constants/animations'
import { RADII } from '@/constants/tokens'

const GAP_PAD  = 4
const LBL_LEFT = 14 // px: the label's left-3.5 and the field's px-3.5 (3.5 × 4px); keep them equal
const R        = RADII.FIELD

// Focus shows in the notched border's colour, which High Contrast doesn't paint: outline-hidden draws an outline there, and only there.
const INPUT_CLS = "text-field-input block w-full rounded-field px-3.5 pr-11 py-3 outline-none focus-visible:outline-hidden border-0 text-foreground bg-field"

interface Dims {
  w: number
  h: number
}

function useDims(ref: RefObject<HTMLElement | null>): Dims {
  const [dims, setDims] = useState<Dims>({ w: 0, h: 0 })
  useEffect(() => {
    if (!ref.current) return
    const ro = new ResizeObserver(() => {
      const el = ref.current
      if (!el) return
      setDims({ w: el.offsetWidth, h: el.offsetHeight })
    })
    ro.observe(ref.current)
    setDims({ w: ref.current.offsetWidth, h: ref.current.offsetHeight })
    return () => ro.disconnect()
  }, [ref])
  return dims
}

interface NotchedBorderProps {
  floated: boolean
  hasError: boolean
  focused: boolean
  labelWidth: number
  width: number
  height: number
}

function NotchedBorder({ floated, hasError, focused, labelWidth, width, height }: NotchedBorderProps) {
  if (!width || !height) return null

  const gapStart = LBL_LEFT - GAP_PAD
  const gapEnd   = LBL_LEFT + (floated ? labelWidth * FIELD_LABEL_SCALE : 0) + GAP_PAD
  const stroke   = hasError ? 'var(--color-destructive)' : focused ? 'var(--color-field-border-focus)' : 'var(--color-field-border)'

  const path = floated
    ? `M ${gapEnd} 0 L ${width-R} 0 Q ${width} 0 ${width} ${R} L ${width} ${height-R} Q ${width} ${height} ${width-R} ${height} L ${R} ${height} Q 0 ${height} 0 ${height-R} L 0 ${R} Q 0 0 ${R} 0 L ${gapStart} 0`
    : `M ${R} 0 L ${width-R} 0 Q ${width} 0 ${width} ${R} L ${width} ${height-R} Q ${width} ${height} ${width-R} ${height} L ${R} ${height} Q 0 ${height} 0 ${height-R} L 0 ${R} Q 0 0 ${R} 0 Z`

  return (
    <svg className="absolute inset-0 w-full h-full pointer-events-none overflow-visible" aria-hidden="true">
      <m.path
        d={path} fill="none" strokeWidth="1" strokeLinecap="round"
        // High Contrast leaves an SVG's colours alone: the edge takes the system's text colour there.
        className="forced-colors:stroke-[CanvasText]!"
        initial={{ stroke }}
        animate={{ stroke }}
        transition={FIELD_MORPH}
      />
    </svg>
  )
}

function useFloatingLabel() {
  const wrapRef  = useRef<HTMLDivElement>(null)
  const labelRef = useRef<HTMLSpanElement>(null)
  const [focused, setFocused] = useState(false)
  const wrapDims  = useDims(wrapRef)
  const labelDims = useDims(labelRef)
  return { focused, setFocused, wrapRef, labelRef, wrapDims, labelWidth: labelDims.w }
}

interface FloatingLabelProps {
  htmlFor: string
  labelRef: RefObject<HTMLSpanElement | null>
  floated: boolean
  hasError: boolean
  focused: boolean
  children: ReactNode
}

function FloatingLabel({ htmlFor, labelRef, floated, hasError, focused, children }: FloatingLabelProps) {
  return (
    <m.label
      htmlFor={htmlFor}
      className="text-field-label absolute left-3.5 pointer-events-none select-none origin-top-left -translate-y-1/2"
      animate={{
        top:   floated ? 0 : '50%',
        scale: floated ? FIELD_LABEL_SCALE : 1,
        color: hasError ? 'var(--color-destructive)' : focused ? 'var(--color-primary)' : 'var(--color-muted-foreground)',
      }}
      transition={FIELD_MORPH}
    >
      <span ref={labelRef}>{children}</span>
    </m.label>
  )
}

interface FloatingLabelInputProps {
  id: string
  label: ReactNode
  name: string
  type: string
  value: string
  onChange: ChangeEventHandler<HTMLInputElement>
  hasError: boolean
  errorId: string
  autoComplete: string
  rightSlot: ReactNode
}

export function FloatingLabelInput({
  id, label, name, type, value, onChange,
  hasError, errorId, autoComplete, rightSlot,
}: FloatingLabelInputProps) {
  const { focused, setFocused, wrapRef, labelRef, wrapDims, labelWidth } = useFloatingLabel()
  const floated = focused || !!value

  return (
    <div ref={wrapRef} className="relative">
      {/* Labeled by <FloatingLabel htmlFor={id}> below — the rule can't see the cross-component association. */}
      {/* react-doctor-disable-next-line react-doctor/control-has-associated-label */}
      <input
        id={id} name={name} type={type} value={value} onChange={onChange}
        onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
        autoComplete={autoComplete} placeholder=""
        className={INPUT_CLS}
        aria-invalid={hasError || undefined}
        aria-describedby={hasError ? errorId : undefined}
      />
      <div className="absolute right-3 inset-y-0 flex items-center">{rightSlot}</div>
      <NotchedBorder floated={floated} hasError={hasError} focused={focused} labelWidth={labelWidth} width={wrapDims.w} height={wrapDims.h} />
      <FloatingLabel htmlFor={id} labelRef={labelRef} floated={floated} hasError={hasError} focused={focused}>
        {label}
      </FloatingLabel>
    </div>
  )
}
