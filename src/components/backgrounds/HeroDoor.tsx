'use client'

import { useEffect, useRef, useState } from 'react'
import { m } from 'motion/react'
import { HERO_BG_REVEAL } from '@/constants/animations'
import { HERO_DOOR } from '@/constants/tokens'
import { HERO_DOOR_FRAGMENT } from './hero-door-shader'
import { useWebGLBackground } from '@/hooks/useWebGLBackground'
import { createAsyncShader } from '@/lib/async-shader'
import { hexToRgbNormalized } from '@/lib/color'
import { MAX_DPR } from '@/lib/shader-canvas'

/** Keeps a big or dense screen under 60 fps' budget on a laptop's built-in graphics. */
const MAX_PIXELS = 1_900_000
const OPEN_SECONDS = 2.4
const POINTER_DAMPENING = 0.25
/** The door's width over its height, as the shader draws it. */
const DOOR_RATIO = 0.62

/**
 * Where the door stands, in units of the hero's height from its centre: beside
 * the text or on the ground under it, whichever lets it stand taller.
 */
function placeDoor(hero: DOMRect, text: DOMRect) {
  const half = hero.width / hero.height / 2
  const room = hero.right - text.right
  const under = (hero.bottom - text.bottom) / hero.height
  const heightBeside = Math.min(0.42, (room * 0.62) / DOOR_RATIO / hero.height)
  const heightUnder = Math.min(0.3, Math.max(0.12, under * 0.56))
  if (heightBeside >= heightUnder) {
    const fromText = Math.min(room / 2, heightBeside * hero.height * 0.55) / hero.height
    return { x: (text.right - hero.left) / hero.height - half + fromText, height: heightBeside, horizon: -0.2, sweep: half * 0.95 }
  }
  return { x: half * 0.4, height: heightUnder, horizon: -0.5 + Math.max(0.1, under * 0.34), sweep: half * 0.9 }
}

function DoorCanvas({ onFirstFrame }: { onFirstFrame: () => void }) {
  const containerRef = useRef<HTMLDivElement>(null)
  const onFirstFrameRef = useRef(onFirstFrame)
  useEffect(() => { onFirstFrameRef.current = onFirstFrame }, [onFirstFrame])

  useWebGLBackground(containerRef, (container) => {
    const colour = (hex: string) => ({ value: hexToRgbNormalized(hex) })
    const { gl, canvas, uniforms, status, draw, isContextLost, release } = createAsyncShader(container, HERO_DOOR_FRAGMENT, {
      uResolution: { value: [1, 1] },
      uPixel: { value: 1 },
      uTime: { value: 0 },
      uOpen: { value: 1 },
      uPointer: { value: [0, 0] },
      uHover: { value: 0 },
      uDoor: { value: [0, 0, 0] },
      uSweep: { value: 0 },
      uInk: colour(HERO_DOOR[0]),
      uDeep: colour(HERO_DOOR[1]),
      uShade: colour(HERO_DOOR[2]),
      uViolet: colour(HERO_DOOR[3]),
      uBrand: colour(HERO_DOOR[4]),
      uCool: colour(HERO_DOOR[5]),
      uLight: colour(HERO_DOOR[6]),
    })
    canvas.className = 'block size-full'

    let rect = container.getBoundingClientRect()
    let target: [number, number] = [0, 0]
    let elapsed = 0
    let lastTime = 0
    let painted = false
    let still = false
    let retry = 0

    const text = container.closest('section')?.querySelector('[data-hero-text]')
    const place = () => {
      const door = placeDoor(rect, text?.getBoundingClientRect() ?? rect)
      uniforms.uDoor.value = [door.x, door.height, door.horizon]
      uniforms.uSweep.value = door.sweep
    }
    const resize = () => {
      rect = container.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR, Math.sqrt(MAX_PIXELS / (rect.width * rect.height)))
      const width = Math.round(rect.width * dpr)
      const height = Math.round(rect.height * dpr)
      // Setting a size clears the canvas, even the same size.
      if (canvas.width !== width) canvas.width = width
      if (canvas.height !== height) canvas.height = height
      uniforms.uResolution.value = [gl.drawingBufferWidth, gl.drawingBufferHeight]
      uniforms.uPixel.value = dpr
      place()
      // Now, or a resize would show one empty frame.
      if (painted) draw()
    }
    // The text can settle after the canvas: a late font, a line that wraps.
    const textObserver = new ResizeObserver(() => {
      rect = container.getBoundingClientRect()
      place()
      // Under reduced motion no loop redraws it.
      if (still) paintStill()
    })
    if (text) textObserver.observe(text)

    // On window: the hero's text and buttons sit above the canvas.
    const onPointerMove = (e: PointerEvent) => {
      target = [
        (e.clientX - rect.left - rect.width / 2) / rect.height,
        (rect.height / 2 - (e.clientY - rect.top)) / rect.height,
      ]
    }
    const onScroll = () => { rect = container.getBoundingClientRect() }
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('scroll', onScroll, { passive: true })

    const paint = () => {
      draw()
      if (!painted) {
        painted = true
        onFirstFrameRef.current()
      }
    }

    // No loop runs under reduced motion, so this waits for the shader itself.
    const paintStill = () => {
      cancelAnimationFrame(retry)
      if (!still || isContextLost()) return
      const now = status()
      if (now === 'ready') paint()
      else if (now === 'waiting') retry = requestAnimationFrame(paintStill)
    }

    return {
      canvas,
      isContextLost,
      resize,
      render(t) {
        still = false
        // The sky placeholder covers it until the shader has compiled.
        if (status() !== 'ready') return
        const dt = lastTime ? Math.min((t - lastTime) / 1000, 0.1) : 0
        lastTime = t
        elapsed += dt
        uniforms.uTime.value = elapsed
        uniforms.uOpen.value = 1 - (1 - Math.min(elapsed / OPEN_SECONDS, 1)) ** 3

        const ease = 1 - Math.exp(-dt / POINTER_DAMPENING)
        const pointer = uniforms.uPointer.value as [number, number]
        pointer[0] += (target[0] - pointer[0]) * ease
        pointer[1] += (target[1] - pointer[1]) * ease
        const [x, height, horizon] = uniforms.uDoor.value as [number, number, number]
        const away = Math.hypot(pointer[0] - x, pointer[1] - horizon - height / 2)
        uniforms.uHover.value = Math.max(0, 1 - away / height)
        paint()
      },
      renderStatic() {
        still = true
        uniforms.uOpen.value = 1
        paintStill()
      },
      dispose() {
        cancelAnimationFrame(retry)
        textObserver.disconnect()
        window.removeEventListener('pointermove', onPointerMove)
        window.removeEventListener('scroll', onScroll)
        release()
      },
    }
  })

  return <div ref={containerRef} className="absolute inset-0" />
}

export default function HeroDoor() {
  const [ready, setReady] = useState(false)

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      <DoorCanvas onFirstFrame={() => setReady(true)} />
      {/* The scene's sky, until the first frame. It stays if there's no WebGL. */}
      <m.div
        className="absolute inset-0 bg-[linear-gradient(to_bottom,var(--color-background)_0%,var(--color-hero-door-2)_70%,var(--color-background)_70%)]"
        initial={{ opacity: 1 }}
        animate={{ opacity: ready ? 0 : 1 }}
        transition={HERO_BG_REVEAL}
      />
    </div>
  )
}
