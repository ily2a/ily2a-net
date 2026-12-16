'use client'

import SceneBackground, { type Scene } from './SceneBackground'
import { BLACK_HOLE_FRAGMENT } from './black-hole-shader'
import { BLACK_HOLE } from '@/constants/tokens'

/** The room right of the words, in px, from which the hole stands there instead of under them. */
const MIN_ROOM_BESIDE = 150

const HOLE: Scene = {
  fragment: BLACK_HOLE_FRAGMENT,
  colours: BLACK_HOLE,
  maxPixels: 1_000_000,
  uniforms: { uAwake: { value: 0 }, uText: { value: [-9, -9, -9, -9] }, uPlace: { value: [0, 0, 0.1, -0.33] } },
  place(uniforms, area, text) {
    if (!text) return
    const x = (px: number) => (px - area.left - area.width / 2) / area.height
    const y = (px: number) => (area.height / 2 - (px - area.top)) / area.height
    uniforms.uText = { value: [x(text.left), y(text.bottom), x(text.right), y(text.top)] }
    const room = (area.right - text.right) / area.height
    const under = (area.bottom - text.bottom) / area.height
    // x, y, size, horizon
    uniforms.uPlace = {
      value: area.right - text.right >= MIN_ROOM_BESIDE
        ? [x(text.right) + Math.min(room * 0.5, 0.26), 0.07, Math.min(0.125, room * 0.36), -0.33]
        : [0.06, -0.5 + under * 0.62, Math.max(0.045, under * 0.17), -0.5 + under * 0.24],
    }
  },
  follow(uniforms, _, ease, moved) {
    const awake = uniforms.uAwake?.value as number
    if (moved) uniforms.uAwake = { value: awake + (1 - awake) * ease }
  },
}

/** Behind the 404 and the password gate. The parent must be a stacking context. */
export default function BlackHole() {
  return <SceneBackground scene={HOLE} cover="bg-background" className="-z-10" />
}
