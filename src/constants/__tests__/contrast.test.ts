import { describe, expect, it } from 'vitest'
import { resolveToken } from './globals-css'

// WCAG 2.2 contrast on the site's colours: 4.5:1 for text (1.4.3), 3:1 for what you need to see
// to find a control or its state: edges, focus rings, state fills and icons (1.4.11). Decoration,
// like a card's border, isn't held to it. The library (ily2a-ui) checks its colours the same way.
// Each pair is "front on back". A see-through colour is laid over what's under it:
// "glass-bg over background" is the glass fill on the page.

type Rgba = [number, number, number, number]

function rgba(token: string): Rgba {
  const value = resolveToken(`--color-${token}`)
  const hex = /^#([0-9a-f]{6})$/i.exec(value)?.[1]
  if (hex) return [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16), 1]
  const parts = /^rgba\(([^)]+)\)$/.exec(value)?.[1]?.split(',').map(Number)
  if (parts?.length === 4) return parts as Rgba
  throw new Error(`--color-${token} is ${value}, which this test can't read`)
}

/** What the eye gets: each layer over the one under it, as the browser blends them. */
function paint(stack: string): Rgba {
  const [bottom, ...layers] = stack.split(' over ').reverse().map(rgba)
  if (bottom![3] !== 1) throw new Error(`"${stack}" has nothing solid at the bottom`)
  return layers.reduce<Rgba>((under, top) => {
    const [r, g, b] = [0, 1, 2].map((i) => top[i]! * top[3] + under[i]! * (1 - top[3]))
    return [r!, g!, b!, 1]
  }, bottom!)
}

function luminance([r, g, b]: Rgba) {
  const linear = (channel: number) => {
    const c = channel / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b)
}

function contrast(front: string, back: string) {
  const [light, dark] = [luminance(paint(`${front} over ${back}`)), luminance(paint(back))].sort((a, b) => b - a)
  return (light! + 0.05) / (dark! + 0.05)
}

const TEXT = 4.5
const EDGE = 3

/** [front, back, where it's used] */
const TEXT_PAIRS: [string, string, string][] = [
  ['foreground', 'background', 'text on the page'],
  ['foreground', 'card', 'text on a card'],
  ['foreground', 'field', 'what you type in a field'],
  ['muted-foreground', 'background', 'secondary text on the page'],
  ['muted-foreground', 'card', 'secondary text on a card'],
  ['muted-foreground', 'field', "a field's floating label and hint"],
  ['primary', 'background', 'links, overlines and accents on the page'],
  ['primary', 'card', 'accents on a card'],
  ['primary-foreground', 'primary', "a primary button's label"],
  ['primary-foreground', 'primary-hover', "a primary button's label, hovered"],
  ['destructive', 'background', 'an error line'],
  ['destructive', 'card', 'an error line on a card'],
  ['on-spotlight-button-dark', 'spotlight-button-dark', "the dark button's label"],
  ['on-spotlight-button-dark', 'spotlight-button-dark-hover', "the dark button's label, hovered"],
  ['on-back-to-top', 'back-to-top', 'the back-to-top arrow'],
  ['on-back-to-top', 'back-to-top-hover', 'the back-to-top arrow, hovered'],
  ['primary-foreground', 'cta-1', '"Book a call", top of its fill'],
  ['primary-foreground', 'cta-2', '"Book a call", bottom of its fill'],
  ['on-close-button', 'close-button', 'the close button'],
  ['on-close-button-hover', 'close-button-hover', 'the close button, hovered'],
  ['on-close-button-pressed', 'close-button-pressed', 'the close button, pressed'],
  ['foreground', 'glass-bg over background', 'text on glass'],
  ['foreground', 'surface-blur over background', 'text on a frosted surface'],
  ['foreground', 'surface-glass over background', 'the navbar and other glass bars'],
  ['muted-foreground', 'glass-bg over background', 'the Web / Mobile option not picked'],
  ['foreground', 'switch-thumb over glass-bg over background', 'the Web / Mobile option picked, on its thumb'],
]

const EDGE_PAIRS: [string, string, string][] = [
  ['ring', 'background', 'a focus ring on the page'],
  ['ring', 'card', 'a focus ring on a card'],
  ['field-border', 'background', "a field's edge, against the page"],
  ['field-border', 'field', "a field's edge, against its own fill"],
  ['field-border-focus', 'field', "a focused field's edge"],
  ['destructive', 'field', "an invalid field's edge"],
  ['on-icon-button', 'background', "an icon button's glyph"],
  ['switch-thumb', 'glass-bg over background', 'the Web / Mobile switch: its thumb on the track'],
]

// Under the bar today. Listed, not hidden: each waits on a decision about the colour.
// When one is fixed, take it out of here, and the test holds it to the bar.
const BELOW_THE_BAR = new Set<string>([])

const cases = [...TEXT_PAIRS.map((pair) => [...pair, TEXT] as const), ...EDGE_PAIRS.map((pair) => [...pair, EDGE] as const)]
const below = cases.filter(([front, back]) => BELOW_THE_BAR.has(`${front} on ${back}`))

describe('contrast', () => {
  it.each(cases.filter(([front, back]) => !BELOW_THE_BAR.has(`${front} on ${back}`)))('%s on %s (%s) reaches %s:1', (front, back, _use, bar) => {
    expect(contrast(front, back)).toBeGreaterThanOrEqual(bar)
  })

  it.each(below)('%s on %s (%s) is still under %s:1, as listed', (front, back, _use, bar) => {
    expect(contrast(front, back)).toBeLessThan(bar)
  })

  it('lists only pairs it checks', () => {
    const checked = new Set(cases.map(([front, back]) => `${front} on ${back}`))
    expect([...BELOW_THE_BAR].filter((pair) => !checked.has(pair))).toEqual([])
  })

  it('works out contrast as WCAG does', () => {
    // White on black is 21:1, and a colour on itself 1:1.
    expect(contrast('foreground', 'foreground')).toBe(1)
    expect(luminance([255, 255, 255, 1])).toBeCloseTo(1)
    expect(luminance([0, 0, 0, 1])).toBe(0)
  })
})
