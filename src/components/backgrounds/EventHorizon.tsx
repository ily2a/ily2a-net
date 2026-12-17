'use client'

import SceneBackground, { type Scene } from './SceneBackground'
import { EVENT_HORIZON_FRAGMENT } from './event-horizon-shader'
import { BREAKPOINTS, SCENE } from '@/constants/tokens'

/** What each column takes of the card from desk up, its 56px padding included.
 *  The headline's type steps up at lg. */
const headlineWidth = () => (window.innerWidth >= BREAKPOINTS.LG ? 490 : 418)
const LINKS_WIDTH = 376

const EVENT_HORIZON: Scene = {
  fragment: EVENT_HORIZON_FRAGMENT,
  colours: SCENE,
  maxPixels: 1_000_000,
  uniforms: { uRing: { value: [0, 0, 1] }, uReach: { value: 1 } },
  place(uniforms, card, text) {
    if (window.innerWidth >= BREAKPOINTS.DESK || !text) {
      // Side by side, it stands in the gap between the headline and the links.
      const headline = headlineWidth()
      const gap = card.width - headline - LINKS_WIDTH
      uniforms.uRing = { value: [headline + gap / 2, card.height / 2, Math.min(card.height * 0.39, gap * 0.35)] }
      uniforms.uReach = { value: Math.min(card.width * 0.2, gap * 0.55) }
    } else {
      // Stacked, it sits among the links, between the handles and their icons.
      const top = text.bottom - card.top
      const room = card.height - top
      uniforms.uRing = { value: [card.width * 0.6, top + room * 0.5, Math.min(card.width * 0.175, room * 0.34)] }
      uniforms.uReach = { value: card.width * 0.34 }
    }
  },
  follow() {},
}

/** Inside the contact card. `data-hero-text` marks the headline and its buttons. */
export default function EventHorizon() {
  return <SceneBackground scene={EVENT_HORIZON} cover="bg-background" />
}
