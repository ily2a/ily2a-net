'use client'

import { useEffect, useRef, useState } from 'react'
import { m } from 'motion/react'
import { HERO_BG_REVEAL } from '@/constants/animations'
import { useWebGLBackground } from '@/hooks/useWebGLBackground'
import { createAsyncShader, type AsyncShader, type Uniforms } from '@/lib/async-shader'
import { hexToRgbNormalized } from '@/lib/color'

/** The device-pixel cap. On a DPR-3 phone a full-screen shader would otherwise
 *  render 9× the pixels, which saturates the GPU and hurts INP. */
const MAX_DPR = 1.5
/** Every other frame at 120 and 144 Hz, all of them at 60 Hz (the hook's maxFps). */
const MAX_FPS = 90
/** This many frames in a row over this long, and the scene holds still: the page needs the time more. */
const SLOW_FRAMES = 8
/** Over 100: Chrome gives any page a frame every 100.7 ms at times (a sleeping screen), however fast the machine. */
const SLOW_FRAME_MS = 120
const OPEN_SECONDS = 2.4
const POINTER_DAMPENING = 0.25

/** A full-screen shader scene. Distances are in units of its height, from its centre. */
export interface Scene {
  fragment: string
  /** What draws it: createAsyncShader, unless the scene needs a glow (createGlowShader). */
  create?: (fragment: string, uniforms: Uniforms) => AsyncShader<Uniforms>
  /** Frames a still picture is made of, for a scene that averages them. One otherwise. */
  stillFrames?: number
  /** uInk, uDeep, uShade, uViolet, uBrand, uCool, uLight. */
  colours: readonly [string, string, string, string, string, string, string]
  /** Keeps a big or dense screen under 60 fps' budget on a laptop's built-in graphics. */
  maxPixels: number
  /** What only this shader reads, at rest. */
  uniforms: Uniforms
  /** Set where the subject stands, from the words' box (`data-hero-text`) when there is one. */
  place: (uniforms: Uniforms, area: DOMRect, text: DOMRect | undefined) => void
  /** React to the eased pointer, once a frame. `moved`: there has been one. */
  follow: (uniforms: Uniforms, pointer: readonly [number, number], ease: number, moved: boolean) => void
}

/** The words the scene stands beside: the nearest ones, looking outwards. */
function findText(from: HTMLElement) {
  for (let scope = from.parentElement; scope; scope = scope.parentElement) {
    const text = scope.querySelector('[data-hero-text]')
    if (text) return text
  }
  return null
}

function SceneCanvas({ scene, onFirstFrame }: { scene: Scene; onFirstFrame: () => void }) {
  const containerRef = useRef<HTMLDivElement>(null)
  const onFirstFrameRef = useRef(onFirstFrame)
  useEffect(() => { onFirstFrameRef.current = onFirstFrame }, [onFirstFrame])

  // For good: a rebuilt context doesn't make the machine faster.
  const tooSlowRef = useRef(false)

  useWebGLBackground(containerRef, (container) => {
    const colour = (hex: string) => ({ value: hexToRgbNormalized(hex) })
    const { gl, canvas, noCard, uniforms, status, draw, finished, isContextLost, release } = (scene.create ?? createAsyncShader)(scene.fragment, {
      uResolution: { value: [1, 1] },
      uPixel: { value: 1 },
      uTime: { value: 0 },
      uOpen: { value: 1 },
      uPointer: { value: [0, 0] },
      uInk: colour(scene.colours[0]),
      uDeep: colour(scene.colours[1]),
      uShade: colour(scene.colours[2]),
      uViolet: colour(scene.colours[3]),
      uBrand: colour(scene.colours[4]),
      uCool: colour(scene.colours[5]),
      uLight: colour(scene.colours[6]),
      ...scene.uniforms,
    })
    canvas.className = 'block size-full'

    let rect = container.getBoundingClientRect()
    const pointer: [number, number] = [0, 0]
    let target: [number, number] = [0, 0]
    let moved = false
    let elapsed = 0
    let lastTime = 0
    let slowFrames = 0
    let painted = false
    let shown = false
    let still = false
    let retry = 0
    let stillLeft = 0

    const text = findText(container)
    const place = () => scene.place(uniforms, rect, text?.getBoundingClientRect())
    const resize = () => {
      rect = container.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR, Math.sqrt(scene.maxPixels / (rect.width * rect.height)))
      const width = Math.round(rect.width * dpr)
      const height = Math.round(rect.height * dpr)
      // Setting a size clears the canvas, even the same size.
      if (canvas.width !== width) canvas.width = width
      if (canvas.height !== height) canvas.height = height
      uniforms.uResolution = { value: [gl.drawingBufferWidth, gl.drawingBufferHeight] }
      uniforms.uPixel = { value: dpr }
      place()
      // Now, or a resize would show one empty frame.
      if (painted) draw()
    }
    // The text can settle after the canvas: a late font, a line that wraps.
    const textObserver = new ResizeObserver(() => {
      rect = container.getBoundingClientRect()
      place()
      // While it holds still no loop redraws it.
      if (still) startStill()
    })
    if (text) textObserver.observe(text)

    // On window: the hero's text and buttons sit above the canvas.
    const onPointerMove = (e: PointerEvent) => {
      moved = true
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
      painted = true
    }
    // The canvas joins the page once its first frame is done. Any sooner, the
    // page would wait for that frame: half a second without a graphics card.
    const show = () => {
      if (shown) return true
      if (!finished()) return false
      shown = true
      container.appendChild(canvas)
      onFirstFrameRef.current()
      return true
    }

    // No loop runs while it holds still, so these wait for the shader, then
    // for the frame, themselves.
    const startStill = () => {
      stillLeft = scene.stillFrames ?? 1
      paintStill()
    }
    const paintStill = () => {
      cancelAnimationFrame(retry)
      if (!still || isContextLost()) return
      const now = status()
      if (now === 'ready') {
        // On the processor each one takes a second: the first will do.
        stillLeft = noCard() ? 0 : stillLeft - 1
        paint()
        if (stillLeft > 0) retry = requestAnimationFrame(paintStill)
        else showStill()
      } else if (now === 'waiting') retry = requestAnimationFrame(paintStill)
    }
    const showStill = () => {
      if (still && !isContextLost() && !show()) retry = requestAnimationFrame(showStill)
    }

    return {
      canvas,
      isContextLost,
      resize,
      render(t) {
        still = false
        // The cover hides it until the shader has compiled.
        if (status() !== 'ready') return
        // Asked only now: at setup, the answer could hold up the page's load.
        if (!painted && noCard()) {
          // The hook stops the loop and calls renderStatic.
          tooSlowRef.current = true
          return
        }
        // The first frame is drawn but not done: the opening waits for it.
        if (painted && !shown) {
          if (!show()) return
          lastTime = 0
        }
        const gap = lastTime ? t - lastTime : 0
        slowFrames = gap > SLOW_FRAME_MS ? slowFrames + 1 : 0
        if (slowFrames >= SLOW_FRAMES) {
          tooSlowRef.current = true
          return
        }
        const dt = Math.min(gap / 1000, 0.1)
        lastTime = t
        elapsed += dt
        uniforms.uTime = { value: elapsed }
        uniforms.uOpen = { value: 1 - (1 - Math.min(elapsed / OPEN_SECONDS, 1)) ** 3 }

        const ease = 1 - Math.exp(-dt / POINTER_DAMPENING)
        pointer[0] += (target[0] - pointer[0]) * ease
        pointer[1] += (target[1] - pointer[1]) * ease
        uniforms.uPointer = { value: pointer }
        scene.follow(uniforms, pointer, ease, moved)
        paint()
        // Starts the wait on the first frame.
        show()
      },
      renderStatic() {
        still = true
        uniforms.uOpen = { value: 1 }
        startStill()
      },
      maxFps: MAX_FPS,
      isTooSlow: () => tooSlowRef.current,
      onPause() {
        lastTime = 0
        slowFrames = 0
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

interface SceneBackgroundProps {
  /** Read once, on mount. */
  scene: Scene
  /** What shows until the first frame, and stays if there's no WebGL. */
  cover: string
  className?: string
}

/** Fills its parent with a shader scene (HeroDoor, BlackHole). */
export default function SceneBackground({ scene, cover, className = '' }: SceneBackgroundProps) {
  const [ready, setReady] = useState(false)

  return (
    <div aria-hidden="true" className={`pointer-events-none absolute inset-0 ${className}`}>
      <SceneCanvas scene={scene} onFirstFrame={() => setReady(true)} />
      <m.div
        className={`absolute inset-0 ${cover}`}
        initial={{ opacity: 1 }}
        animate={{ opacity: ready ? 0 : 1 }}
        transition={HERO_BG_REVEAL}
      />
    </div>
  )
}
