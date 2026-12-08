// Reads the two token layers out of src/app/globals.css for tokens.test.ts and
// design-tokens.test.ts. Not a test file itself (vitest runs *.test.ts only).
import { readFileSync } from 'node:fs'
import path from 'node:path'

export const GLOBALS_PATH = path.resolve(process.cwd(), 'src/app/globals.css')
export const GLOBALS_CSS = readFileSync(GLOBALS_PATH, 'utf8')

export const stripCssComments = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '')

interface Block {
  body: string
  start: number
  end: number
}

// The first block whose opening matches, found by matching braces.
function findBlock(css: string, opening: RegExp): Block {
  const match = opening.exec(css)
  if (!match) throw new Error(`${opening} not found in globals.css`)
  const open = css.indexOf('{', match.index)
  let depth = 0
  for (let i = open; i < css.length; i++) {
    if (css[i] === '{') depth++
    else if (css[i] === '}' && --depth === 0) return { body: css.slice(open + 1, i), start: match.index, end: i + 1 }
  }
  throw new Error(`${opening} block in globals.css is never closed`)
}

/** Each `--name: value;` in a block body. A name declared twice throws. */
export function declarations(body: string): Map<string, string> {
  const map = new Map<string, string>()
  for (const [, name = '', value = ''] of body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
    if (map.has(name)) throw new Error(`${name} is declared twice in globals.css`)
    map.set(name, value.trim().replace(/\s+/g, ' '))
  }
  return map
}

const css = stripCssComments(GLOBALS_CSS)
const rootBlock = findBlock(css, /^:root\s*\{/m)
const themeBlock = findBlock(css, /^@theme inline\s*\{/m)

/** Layer 1, the :root block: raw values, e.g. --color-amethyst-400 → #b2adc7. */
export const PRIMITIVES = declarations(rootBlock.body)
/** Layer 2, the @theme block: e.g. --color-surface → var(--color-ink-900). */
export const THEME = declarations(themeBlock.body)
/** globals.css less its comments and both token blocks: the rules that use the tokens. */
export const RULES_CSS =
  css.slice(0, rootBlock.start) + css.slice(rootBlock.end, themeBlock.start) + css.slice(themeBlock.end)

/** A value that is a single var() and nothing else. */
export const VAR_ONLY = /^var\((--[\w-]+)\)$/

/** A token's raw value, following var() through both layers. */
export function resolveToken(name: string): string {
  const value = THEME.get(name) ?? PRIMITIVES.get(name)
  if (value === undefined) throw new Error(`${name} is not defined in globals.css`)
  const target = VAR_ONLY.exec(value)?.[1]
  return target ? resolveToken(target) : value
}

/** The names under a prefix, without it: tokenNames(THEME, '--radius-') → ['card', 'chip', …]. */
export const tokenNames = (layer: Map<string, string>, prefix: string) =>
  [...layer.keys()].filter((name) => name.startsWith(prefix)).map((name) => name.slice(prefix.length))
