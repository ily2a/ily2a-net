import { describe, it, expect } from 'vitest'
import {
  AMETHYST, BACKGROUND, BREAKPOINTS, CONTACT_BG, HERO_DOOR, INK, NOTFOUND_BG, RADII, VIOLET,
} from '@/constants/tokens'
import { PRIMITIVES, THEME, resolveToken, tokenNames } from './globals-css'

// tokens.ts hand-copies some globals.css values for places CSS can't reach.
// Read the real CSS so a value changed on one side only fails here instead of
// drifting silently.

const lower = (value: string) => value.toLowerCase()
const px = (name: string) => Number.parseFloat(resolveToken(name))
// RADII.FIELD ↔ --radius-field, BREAKPOINTS.DESK ↔ --breakpoint-desk
const cssName = (key: string) => key.toLowerCase().replaceAll('_', '-')
// A ramp's steps in the :root block, e.g. ramp('ink') → ['50', '400', …].
// Translucent steps (amethyst-400-20) aren't ramp steps.
const ramp = (name: string) => tokenNames(PRIMITIVES, `--color-${name}-`).filter((step) => /^\d+$/.test(step))
// A WebGL background's colour stops, --color-<name>-1, -2, … in order.
const stops = (name: string) =>
  tokenNames(THEME, `--color-${name}-`)
    .filter((step) => /^\d+$/.test(step))
    .sort((a, b) => Number(a) - Number(b))
    .map((step) => lower(resolveToken(`--color-${name}-${step}`)))

describe('tokens.ts mirrors globals.css', () => {
  it.each(Object.entries(AMETHYST))('AMETHYST[%s]', (step, hex) => {
    expect(lower(hex)).toBe(lower(resolveToken(`--color-amethyst-${step}`)))
  })

  it.each(Object.entries(INK))('INK[%s]', (step, hex) => {
    expect(lower(hex)).toBe(lower(resolveToken(`--color-ink-${step}`)))
  })

  it('mirrors every amethyst and ink step', () => {
    expect(Object.keys(AMETHYST).sort()).toEqual(ramp('amethyst').sort())
    expect(Object.keys(INK).sort()).toEqual(ramp('ink').sort())
  })

  it('VIOLET', () => {
    expect(lower(VIOLET)).toBe(lower(resolveToken('--color-violet')))
  })

  it('BACKGROUND', () => {
    expect(lower(BACKGROUND)).toBe(lower(resolveToken('--color-background')))
  })

  it.each([
    ['HERO_DOOR', HERO_DOOR, 'hero-door'],
    ['CONTACT_BG', CONTACT_BG, 'contact-bg'],
    ['NOTFOUND_BG', NOTFOUND_BG, 'notfound-bg'],
  ] as const)('%s', (_, mirror, name) => {
    expect(mirror.map(lower)).toEqual(stops(name))
  })

  it.each(Object.entries(RADII).filter(([key]) => key !== 'FULL'))('RADII.%s', (key, value) => {
    expect(value).toBe(px(`--radius-${cssName(key)}`))
  })

  it('RADII.FULL stands in for the full keyword, which is no token', () => {
    expect(THEME.has('--radius-full')).toBe(false)
  })

  it.each(Object.entries(BREAKPOINTS))('BREAKPOINTS.%s', (key, value) => {
    expect(value).toBe(px(`--breakpoint-${cssName(key)}`))
  })

  // `initial` switches a Tailwind default off; it isn't a breakpoint to mirror.
  it('mirrors every --breakpoint-* token', () => {
    const breakpoints = tokenNames(THEME, '--breakpoint-').filter((name) => THEME.get(`--breakpoint-${name}`) !== 'initial')
    expect(breakpoints.sort()).toEqual(Object.keys(BREAKPOINTS).map(cssName).sort())
  })

  it("switches off Tailwind's default sm and 2xl breakpoints", () => {
    expect(THEME.get('--breakpoint-sm')).toBe('initial')
    expect(THEME.get('--breakpoint-2xl')).toBe('initial')
  })
})
