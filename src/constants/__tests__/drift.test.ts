import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

// The portfolio and the component library (ui.ily2a.net) share their token names,
// type classes and values. This fails when one side changes alone. Run it by itself with
// `npm run drift`. It reads the library's folder beside this one, and skips
// where that isn't there (CI, Vercel, anyone else's clone). The library has
// the same check, which also catches a name that only the library has.

const HERE = path.resolve(process.cwd(), 'src/app/globals.css')
const THERE = path.resolve(process.cwd(), "../ily's lib/src/app/globals.css")

// Different on purpose.
const MAY_DIFFER = new Set(['--font-sans']) // the library adds system fallbacks

function read(file: string) {
  const css = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
  const clean = (value = '') => value.trim().replace(/\s+/g, ' ')
  // The token blocks end where the base layer begins.
  const blocks = css.slice(0, css.indexOf('@layer base'))
  const tokens = new Map([...blocks.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map(([, name = '', value]) => [name, clean(value)]))
  const classes = new Map([...css.matchAll(/^\.([\w-]+)\s*\{\s*(@apply [^}]*)\}/gm)].map(([, name = '', body]) => [name, clean(body)]))
  // A token's raw value: the two files reach it through different layers.
  const resolve = (value: string): string =>
    value.replace(/var\((--[\w-]+)\)/g, (whole, name: string) => (tokens.has(name) ? resolve(tokens.get(name)!) : whole))
  return { tokens, classes, value: (name: string) => resolve(tokens.get(name)!).toLowerCase() }
}

describe.skipIf(!existsSync(THERE))('no drift from the library', () => {
  const here = read(HERE)
  const there = existsSync(THERE) ? read(THERE) : here

  it('shared tokens have the same value', () => {
    const shared = [...here.tokens.keys()].filter((name) => there.tokens.has(name) && !MAY_DIFFER.has(name))
    expect(shared.length, 'the files no longer share their names').toBeGreaterThan(100)
    const drift = shared
      .filter((name) => here.value(name) !== there.value(name))
      .map((name) => `${name}: ${here.value(name)} here, ${there.value(name)} in the library`)
    expect(drift).toEqual([])
  })

  it('shared type classes are the same', () => {
    const shared = [...here.classes.keys()].filter((name) => there.classes.has(name))
    expect(shared.length, 'the files no longer share their classes').toBeGreaterThan(10)
    const drift = shared
      .filter((name) => here.classes.get(name) !== there.classes.get(name))
      .map((name) => `.${name}: ${here.classes.get(name)} here, ${there.classes.get(name)} in the library`)
    expect(drift).toEqual([])
  })
})
