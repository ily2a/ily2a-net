'use client'

import SceneBackground, { type Scene } from './SceneBackground'
import { HERO_DOOR_FRAGMENT } from './hero-door-shader'
import { HERO_DOOR } from '@/constants/tokens'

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

const DOOR: Scene = {
  fragment: HERO_DOOR_FRAGMENT,
  colours: HERO_DOOR,
  maxPixels: 1_900_000,
  uniforms: { uHover: { value: 0 }, uDoor: { value: [0, 0, 0] }, uSweep: { value: 0 } },
  place(uniforms, hero, text) {
    const door = placeDoor(hero, text ?? hero)
    uniforms.uDoor = { value: [door.x, door.height, door.horizon] }
    uniforms.uSweep = { value: door.sweep }
  },
  follow(uniforms, [pointerX, pointerY]) {
    const [x, height, horizon] = uniforms.uDoor?.value as [number, number, number]
    const away = Math.hypot(pointerX - x, pointerY - horizon - height / 2)
    uniforms.uHover = { value: Math.max(0, 1 - away / height) }
  },
}

/** The home hero's scene. Its sky shows until the first frame, and stays if there's no WebGL. */
export default function HeroDoor() {
  return (
    <SceneBackground
      scene={DOOR}
      cover="bg-[linear-gradient(to_bottom,var(--color-background)_0%,var(--color-hero-door-2)_70%,var(--color-background)_70%)]"
    />
  )
}
