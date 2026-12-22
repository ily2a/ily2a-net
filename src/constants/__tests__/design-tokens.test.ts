import { beforeAll, describe, expect, it } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import ts from 'typescript'
import postcss from 'postcss'
import tailwindcss from '@tailwindcss/postcss'
import { __unstable__loadDesignSystem } from 'tailwindcss'
import { GLOBALS_CSS, GLOBALS_PATH, PRIMITIVES, RULES_CSS, THEME, VAR_ONLY, tokenNames } from './globals-css'
import { EASE_OUT } from '@/constants/animations'

// The token rules in design.md › Tokens, checked against the real sources:
// primitives hold raw values, semantic tokens point at them, and the site
// reads semantic tokens only.
//
// Site code is every script in src except each live demo's own UI
// (src/demos/<id>/**, which follows that project's design system), the tests,
// and constants/tokens.ts (the JS mirror, which tokens.test.ts checks). On the
// CSS side it's globals.css outside its two token blocks.

const SRC = path.resolve(process.cwd(), 'src')
const requireFromRoot = createRequire(path.resolve(process.cwd(), 'package.json'))

// Variables the site writes at runtime or gets from elsewhere, not tokens.
const RUNTIME_VARS = new Map([
  ['--mx', 'pointer x, written by useSpotlight'],
  ['--my', 'pointer y, written by useSpotlight'],
  ['--ca', "ContactButton's conic angle, written on hover"],
  ['--device-screen-width', "DeviceFrame's demo screen width, for the phone's corners"],
  ['--frame-fit', "DeviceFrame's inline max width"],
  ['--frame-full', "DeviceFrame's full-screen max width"],
  ['--demo-accent', "each live demo's tokens.css"],
  ['--font-satoshi', 'next/font'],
])

// Read only by tokens.ts mirrors, for WebGL and metadata (tokens.test.ts).
const MIRRORED = /^--color-(?:background|scene-\d+)$/

const COLOR_ROLES = new Set(tokenNames(THEME, '--color-'))
const RADIUS_ROLES = new Set(tokenNames(THEME, '--radius-'))
const SHADOWS = new Set(tokenNames(THEME, '--shadow-'))
const BLUR_ROLES = new Set(tokenNames(THEME, '--blur-'))
const DURATION_ROLES = new Set(tokenNames(THEME, '--transition-duration-'))
// The type scale (globals.css › Type scale): read only by the type classes.
const TYPE_SIZES = new Set(tokenNames(THEME, '--text-'))
const LEADINGS = new Set(tokenNames(THEME, '--leading-'))
const TRACKINGS = new Set(tokenNames(THEME, '--tracking-'))
const TYPE_STEP = /^-?(?:text-(?:\d|em-)|leading-|tracking-)/
// Ease roles, plus Tailwind's own named curves.
const EASE_ROLES = new Set([...tokenNames(THEME, '--ease-'), 'in', 'out', 'in-out'])

// ─── Reading the sources ─────────────────────────────────────────

function filesIn(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name)
    return entry.isDirectory() ? filesIn(full) : [full]
  })
}

const FILES = filesIn(SRC).map((file) => path.relative(SRC, file).replaceAll('\\', '/'))
const SITE_FILES = FILES.filter((file) =>
  /\.[cm]?[jt]sx?$/.test(file) &&
  !/^demos\/[^/]+\//.test(file) &&
  !file.includes('__tests__/') &&
  file !== 'constants/tokens.ts')
const DEMO_CSS = FILES.filter((file) => /^demos\/[^/]+\/.+\.css$/.test(file))

const PRIMITIVE_EXPORTS = new Set(['AMETHYST', 'INK', 'VIOLET'])
// A var() name or a class prefix cut off by a ${}: neither Tailwind nor these
// checks can see the whole name.
const CUT_NAME = /(?:var\(\s*--[\w-]*|(?:^|[\s:])(?:bg|text|border(?:-[a-z]{1,2})?|outline|ring|ring-offset|divide|fill|stroke|from|via|to|decoration|caret|accent|placeholder|shadow|rounded(?:-[a-z]{1,2})?)-)$/

interface Source {
  file: string
  /** Every string literal and every static piece of a template literal. */
  strings: string[]
  cutNames: string[]
  primitiveImports: string[]
  /** Motion timing written as a number (`duration: 0.3`) instead of a role. */
  rawTimings: string[]
}

// Motion's timing keys. Their values live in constants/animations.ts.
const TIMING_KEYS = new Set([
  'duration', 'delay', 'ease', 'stiffness', 'damping', 'mass', 'bounce',
  'restDelta', 'staggerChildren', 'delayChildren', 'repeatDelay',
])
const MOTION_TOKENS_FILE = 'constants/animations.ts'
const isNumberish = (node: ts.Expression): boolean =>
  ts.isNumericLiteral(node) ||
  (ts.isArrayLiteralExpression(node) && node.elements.length > 0 && node.elements.every((el) => ts.isNumericLiteral(el)))
// Motion's values: a distance, size or opacity other than 0 and 1 (rest and
// none) names a role or a SHIFT_* step in constants/animations.ts.
const MOTION_VALUE_KEYS = new Set(['x', 'y', 'scale', 'scaleX', 'scaleY', 'opacity', 'rotate', 'pathLength'])
const rawMotionNumbers = (node: ts.Expression): string[] => {
  if (ts.isParenthesizedExpression(node)) return rawMotionNumbers(node.expression)
  if (ts.isNumericLiteral(node)) return node.text === '0' || node.text === '1' ? [] : [node.text]
  if (ts.isPrefixUnaryExpression(node) && ts.isNumericLiteral(node.operand)) return node.operand.text === '0' ? [] : [`-${node.operand.text}`]
  if (ts.isArrayLiteralExpression(node)) return node.elements.flatMap((el) => rawMotionNumbers(el as ts.Expression))
  if (ts.isConditionalExpression(node)) return [...rawMotionNumbers(node.whenTrue), ...rawMotionNumbers(node.whenFalse)]
  return []
}

function readSource(file: string): Source {
  const text = readFileSync(path.join(SRC, file), 'utf8')
  const kind = /x$/.test(file) ? ts.ScriptKind.TSX : ts.ScriptKind.TS
  const root = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, kind)
  const source: Source = { file, strings: [], cutNames: [], primitiveImports: [], rawTimings: [] }
  const visit = (node: ts.Node): void => {
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      source.strings.push(node.text)
    } else if (ts.isTemplateExpression(node)) {
      const pieces = [node.head.text, ...node.templateSpans.map((span) => span.literal.text)]
      source.strings.push(...pieces)
      source.cutNames.push(...pieces.slice(0, -1).filter((piece) => CUT_NAME.test(piece)))
    } else if (
      file !== MOTION_TOKENS_FILE &&
      ts.isPropertyAssignment(node) &&
      ts.isIdentifier(node.name) &&
      TIMING_KEYS.has(node.name.text) &&
      isNumberish(node.initializer) &&
      // 0 is "none", the same in any unit.
      node.initializer.getText() !== '0'
    ) {
      source.rawTimings.push(`${node.name.text}: ${node.initializer.getText()}`)
    } else if (
      file !== MOTION_TOKENS_FILE &&
      ts.isPropertyAssignment(node) &&
      ts.isIdentifier(node.name) &&
      MOTION_VALUE_KEYS.has(node.name.text) &&
      rawMotionNumbers(node.initializer).length > 0
    ) {
      source.rawTimings.push(`${node.name.text}: ${node.initializer.getText()}`)
    } else if (
      ts.isImportDeclaration(node) &&
      ts.isStringLiteral(node.moduleSpecifier) &&
      node.moduleSpecifier.text.endsWith('constants/tokens')
    ) {
      const bindings = node.importClause?.namedBindings
      if (bindings && ts.isNamespaceImport(bindings)) source.primitiveImports.push(`* as ${bindings.name.text}`)
      if (bindings && ts.isNamedImports(bindings)) {
        for (const element of bindings.elements) {
          const name = (element.propertyName ?? element.name).text
          if (PRIMITIVE_EXPORTS.has(name)) source.primitiveImports.push(name)
        }
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(root)
  return source
}

const SOURCES = SITE_FILES.map(readSource)
const SITE_STRINGS = SOURCES.flatMap(({ strings }) => strings)

// globals.css outside the token blocks: its @apply lists, its declarations and
// the classes it defines.
const APPLY_TOKENS = [...RULES_CSS.matchAll(/@apply\s+([^;]+);/g)].flatMap(([, list = '']) => list.trim().split(/\s+/))
const CSS_DECLARATIONS = [...RULES_CSS.matchAll(/([a-z-]+)\s*:\s*([^;{}]+);/g)].map(([, property = '', value = '']) => ({
  property,
  value: value.trim(),
}))
const CUSTOM_CLASSES = new Set([...RULES_CSS.matchAll(/\.([a-z_][\w-]*)/gi)].map(([, name = '']) => name))

// ─── Recognising colours and variables ───────────────────────────

const NAMED_COLORS = new Set(
  ('aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown ' +
  'burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan ' +
  'darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid ' +
  'darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet ' +
  'deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ' +
  'ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki ' +
  'lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow ' +
  'lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray ' +
  'lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine ' +
  'mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise ' +
  'mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab ' +
  'orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru ' +
  'pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown ' +
  'seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen steelblue tan ' +
  'teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen').split(' '),
)
const COLOR_FUNCTION = /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color-mix|color)\(|\btransparent\b/gi
const CSS_VALUE = /\b(?:var|calc|rgba?|hsla?|[a-z-]*gradient)\(|\d(?:px|%|deg|r?em|m?s)\b/

/** Raw colours in a string: hex, colour functions, `transparent`, and named colours in CSS values. */
function rawColors(text: string): string[] {
  const found = [...text.matchAll(COLOR_FUNCTION)].map(([match]) => match)
  const whole = text.trim().toLowerCase()
  if (NAMED_COLORS.has(whole)) found.push(whole)
  else if (CSS_VALUE.test(text)) found.push(...(whole.match(/[a-z]+/g) ?? []).filter((word) => NAMED_COLORS.has(word)))
  return found
}

/** The variables a string reads: var(--x), and Tailwind's (--x) shorthand. */
// var(--x) and Tailwind's (--x) shorthand; not a CSS function such as --spacing(8).
const varRefs = (text: string) => [...text.matchAll(/(?:var\(\s*|\()(--[\w-]+)(?![\w(-])/g)].map(([, name = '']) => name)

// ─── Checking Tailwind classes ───────────────────────────────────

type DesignSystem = Awaited<ReturnType<typeof __unstable__loadDesignSystem>>
type Candidate = ReturnType<DesignSystem['parseCandidate']>[number]
interface CssNode {
  kind: string
  name?: string
  property?: string
  value?: string
  nodes?: CssNode[]
}

const COLOR_PROPERTY = /^(?:color|fill|stroke|accent-color|caret-color|outline-color|text-decoration-color|background-color|border(?:-(?:top|right|bottom|left|inline|block)(?:-(?:start|end))?)?-color|--tw-(?:gradient-(?:from|via|to)|(?:inset-)?shadow-color|(?:inset-)?ring-color|ring-offset-color|drop-shadow-color|text-shadow-color))$/
const RADIUS_PROPERTY = /^border(?:-[a-z]+)*-radius$/
const SHADOW_ROOT = /^(?:inset-|drop-|text-)?shadow$/
const BLUR_ROOT = /^(?:backdrop-)?blur$/
const COLOR_KEYWORDS = new Set(['inherit', 'current', 'none'])
// CSS system colours, which Windows High Contrast fills from the user's theme.
const SYSTEM_COLORS = /^(?:Canvas|CanvasText|LinkText|VisitedText|ActiveText|ButtonFace|ButtonText|ButtonBorder|Field|FieldText|Highlight|HighlightText|SelectedItem|SelectedItemText|Mark|MarkText|GrayText|AccentColor|AccentColorText)$/
// Utility roots that take colour, radius, shadow or blur tokens. A class on one of
// them that builds no CSS names a token that doesn't exist (a typo, a
// primitive, or a removed name), and would silently do nothing.
const TOKEN_ROOT = /^(?:bg|text|border(?:-[a-z]{1,2})?|outline|ring|ring-offset|inset-ring|divide|fill|stroke|from|via|to|decoration|caret|accent|placeholder|(?:inset-|drop-|text-)?shadow|rounded(?:-[a-z]{1,2})?|(?:backdrop-)?blur)$/

let designSystem: DesignSystem

interface ClassCheck {
  /** Tailwind builds CSS for it, it's a globals.css class, or it's a broken token class. */
  isClass: boolean
  problem?: string
  /** The tokens it reads, e.g. --color-card. */
  uses: string[]
}
const classChecks = new Map<string, ClassCheck>()

/** `tab:mouse:hidden` → `hidden`. */
function withoutVariants(token: string): string {
  let depth = 0
  let start = 0
  for (let i = 0; i < token.length; i++) {
    if (token[i] === '[' || token[i] === '(') depth++
    else if (token[i] === ']' || token[i] === ')') depth--
    else if (token[i] === ':' && depth === 0) start = i + 1
  }
  return token.slice(start).replace(/^!|!$/g, '')
}

function declarationsOf(nodes: CssNode[]): CssNode[] {
  return nodes.flatMap((node) => {
    if (node.kind === 'declaration') return [node]
    if (node.kind === 'at-rule' && node.name === '@property') return []
    return declarationsOf(node.nodes ?? [])
  })
}

function build(candidate: Candidate): CssNode[] {
  try {
    const rules = designSystem.compileAstNodes(candidate) as unknown as { node: CssNode }[]
    return declarationsOf(rules.map(({ node }) => node))
  } catch {
    return []
  }
}

function checkClass(token: string): ClassCheck {
  const cached = classChecks.get(token)
  if (cached) return cached
  const candidates = designSystem.parseCandidate(token)
  const built = candidates.map((candidate) => ({ candidate, declarations: build(candidate) }))
    .filter(({ declarations }) => declarations.length > 0)
  const result: ClassCheck = { isClass: built.length > 0, uses: [] }

  if (built.length === 0) {
    const first = candidates[0]
    if (CUSTOM_CLASSES.has(withoutVariants(token))) result.isClass = true
    // A root with a value (`bg-amethyst-400`), not a bare word (`'text'`).
    else if (first?.kind === 'functional' && first.value && TOKEN_ROOT.test(first.root)) {
      result.isClass = true
      result.problem = 'builds no CSS: names a token that does not exist'
    }
  }

  for (const { candidate, declarations } of built) {
    const value = candidate.kind === 'functional' ? candidate.value : null
    const named = value?.kind === 'named' ? value.value : null
    const arbitrary = candidate.kind === 'arbitrary' || value?.kind === 'arbitrary'
    const modifier = 'modifier' in candidate ? candidate.modifier : null
    const sets = (pattern: RegExp) => declarations.some(({ property }) => pattern.test(property ?? ''))
    // High Contrast's own colours (forced-colors:bg-[Highlight]) are the user's theme, not ours.
    const systemColor = /(?:^|:)forced-colors:/.test(token) && value?.kind === 'arbitrary' && SYSTEM_COLORS.test(value.value)

    if (sets(COLOR_PROPERTY) && !systemColor) {
      if (arbitrary) result.problem = 'arbitrary colour: name a colour role'
      else if (modifier) result.problem = 'opacity modifier: give the translucent colour a role'
      else if (named && COLOR_ROLES.has(named)) result.uses.push(`--color-${named}`)
      else if (!named || !COLOR_KEYWORDS.has(named)) result.problem = 'not a colour role'
    }
    if (sets(RADIUS_PROPERTY)) {
      if (arbitrary) result.problem = 'arbitrary radius: name a radius role'
      else if (named && RADIUS_ROLES.has(named)) result.uses.push(`--radius-${named}`)
      else if (named !== 'none' && named !== 'full') result.problem = 'not a radius role, none or full'
    }
    if (candidate.kind === 'functional' && SHADOW_ROOT.test(candidate.root)) {
      if (candidate.root === 'shadow' && named && SHADOWS.has(named)) result.uses.push(`--shadow-${named}`)
      else if (named !== 'none') result.problem = 'not a shadow token or none'
    }
    // Page layers name a role (z-float, z-gate, z-dialog, z-cursor); a
    // component's own stacking order uses the steps 0 to 10.
    if (candidate.kind === 'functional' && candidate.root === 'z' && candidate.value) {
      if (arbitrary) result.problem = 'arbitrary z-index: use a layer role or a step'
      else if (named && /^\d+$/.test(named) && Number(named) > 10) result.problem = 'a page layer: use a z-index role'
    }
    // Type: a step of the type scale, never an arbitrary value or Tailwind's
    // own sizes (text-sm, leading-snug); leading-none is the one keyword. An
    // unknown leading-N would quietly fall back to the spacing scale.
    if (sets(/^font-size$/)) {
      if (arbitrary) result.problem = 'arbitrary font size: use a type-scale step'
      else if (!named || !TYPE_SIZES.has(named)) result.problem = 'not a type-scale step'
    }
    if (candidate.kind === 'functional' && candidate.value && candidate.root === 'leading') {
      if (arbitrary) result.problem = 'arbitrary leading: use a type-scale step'
      else if (!named || (!LEADINGS.has(named) && named !== 'none')) result.problem = 'not a leading step or none'
    }
    if (candidate.kind === 'functional' && candidate.value && candidate.root === 'tracking') {
      if (arbitrary) result.problem = 'arbitrary tracking: use a type-scale step'
      else if (!named || !TRACKINGS.has(named)) result.problem = 'not a tracking step'
    }
    // Sizes come from the spacing scale or a role: no px inside a [value],
    // calc() included (--spacing(n) names the step).
    if (arbitrary && /\d(?:\.\d+)?px\b/.test(token)) result.problem = 'raw px: use a spacing step, --spacing(n) or a role'
    // CSS transitions name a duration role and an ease role (or one of
    // Tailwind's curves); delays stay in Motion.
    if (candidate.kind === 'functional' && candidate.value && candidate.root === 'duration') {
      if (arbitrary) result.problem = 'arbitrary duration: name a duration role'
      else if (named && DURATION_ROLES.has(named)) result.uses.push(`--transition-duration-${named}`)
      else result.problem = 'not a duration role'
    }
    if (candidate.kind === 'functional' && candidate.value && candidate.root === 'ease') {
      if (arbitrary) result.problem = 'arbitrary ease: name an ease role'
      else if (!named || !EASE_ROLES.has(named)) result.problem = 'not an ease role'
    }
    if (candidate.kind === 'functional' && candidate.value && candidate.root === 'delay') {
      result.problem = 'a CSS delay: time it in Motion (constants/animations.ts)'
    }
    // A blur with a value: the bare word (an animated filter's name in a string) isn't a class.
    if (candidate.kind === 'functional' && candidate.value && BLUR_ROOT.test(candidate.root)) {
      if (arbitrary) result.problem = 'arbitrary blur: name a blur role'
      else if (named && BLUR_ROLES.has(named)) result.uses.push(`--blur-${named}`)
      else if (named !== 'none') result.problem = 'not a blur role or none'
    }
  }

  classChecks.set(token, result)
  return result
}

const classProblems: string[] = []
const classUses = new Set<string>()

const APPLY = 'globals.css @apply'

function checkClassList(where: string, tokens: string[]) {
  const checks = tokens.map(checkClass)
  // Prose ("Image with a rounded border") isn't a class list.
  if (!checks.every(({ isClass }) => isClass)) return
  checks.forEach(({ problem, uses }, i) => {
    const token = tokens[i] ?? ''
    if (problem) classProblems.push(`${where}: ${token} (${problem})`)
    // Components set type through a type class, never its steps.
    else if (where !== APPLY && TYPE_STEP.test(withoutVariants(token))) classProblems.push(`${where}: ${token} (a type step: use a type class)`)
    uses.forEach((name) => classUses.add(name))
  })
}

beforeAll(async () => {
  designSystem = await __unstable__loadDesignSystem(GLOBALS_CSS, {
    base: path.dirname(GLOBALS_PATH),
    async loadStylesheet(id, base) {
      const file = id === 'tailwindcss' ? requireFromRoot.resolve('tailwindcss/index.css') : path.resolve(base, id)
      return { path: file, base: path.dirname(file), content: readFileSync(file, 'utf8') }
    },
  })
  for (const { file, strings } of SOURCES) {
    for (const text of strings) {
      const tokens = text.trim().split(/\s+/).filter(Boolean)
      if (tokens.length > 0) checkClassList(file, tokens)
    }
  }
  checkClassList(APPLY, APPLY_TOKENS)
}, 60_000)

// ─── The rules ───────────────────────────────────────────────────

describe('primitives: the :root block', () => {
  it('hold raw colours, radii and blurs only', () => {
    const wrong = [...PRIMITIVES].filter(([name, value]) => {
      if (name.startsWith('--color-')) return !/^#[0-9a-f]{6}$|^rgba\(\d{1,3}, \d{1,3}, \d{1,3}, 0\.\d{2}\)$/.test(value)
      if (name.startsWith('--radius-') || name.startsWith('--blur-')) return !/^\d+px$/.test(value)
      return true
    })
    expect(wrong).toEqual([])
  })

  // radius-8 is 8px. A solid colour is named by hue and step; a translucent
  // one adds its alpha to the colour it's made from (amethyst-400-20 is
  // amethyst-400 at 20%). White has no solid primitive, since nothing uses it
  // opaque, so its steps are measured against #ffffff.
  it('are named for the value they hold', () => {
    const wrong = [...PRIMITIVES].filter(([name, value]) => {
      const px = /^--(radius|blur)-/.exec(name)?.[1]
      if (px) return value !== `${name.slice(`--${px}-`.length)}px`
      const rgba = /^rgba\((\d+), (\d+), (\d+), (0\.\d+)\)$/.exec(value)
      if (!rgba) return !/^--color-[a-z]+(?:-\d+)?$/.test(name)
      const [, baseName = '', step = ''] = /^(--color-.+)-(\d+)$/.exec(name) ?? []
      const base = baseName === '--color-white' ? '#ffffff' : PRIMITIVES.get(baseName)
      if (!base || !/^#[0-9a-f]{6}$/.test(base)) return true
      const rgb = [1, 3, 5].map((i) => Number.parseInt(base.slice(i, i + 2), 16))
      return !rgb.every((channel, i) => channel === Number(rgba[i + 1])) || Number(rgba[4]) !== Number(step) / 100
    })
    expect(wrong).toEqual([])
  })

  it('hold no value twice', () => {
    const seen = new Map<string, string>()
    const twice: string[] = []
    for (const [name, value] of PRIMITIVES) {
      // Per kind: radius-8 and blur-8 are both 8px, and that's fine.
      const key = `${/^--([a-z]+)-/.exec(name)?.[1]}:${value.toLowerCase().replace(/\s/g, '')}`
      const first = seen.get(key)
      if (first) twice.push(`${first} = ${name}`)
      seen.set(key, name)
    }
    expect(twice).toEqual([])
  })

  it('are each used by a semantic token', () => {
    const pointedAt = new Set([...THEME.values()].flatMap(varRefs))
    expect([...PRIMITIVES.keys()].filter((name) => !pointedAt.has(name))).toEqual([])
  })
})

describe('semantic tokens: the @theme block', () => {
  // Worked out from the phone's rendered width, so no fixed primitive.
  const COMPUTED = ['--radius-device', '--radius-device-screen']

  it('each colour, radius and blur token points at one primitive of its kind', () => {
    const wrong = [...THEME].filter(([name, value]) => {
      const kind = /^--(color|radius|blur)-/.exec(name)?.[1]
      if (!kind || name === '--color-clear' || COMPUTED.includes(name)) return false
      const target = VAR_ONLY.exec(value)?.[1]
      return !target || !PRIMITIVES.has(target) || !target.startsWith(`--${kind}-`)
    })
    expect(wrong).toEqual([])
  })

  it('the CSS ease role mirrors EASE_OUT', () => {
    expect(THEME.get('--ease-out-strong')).toBe(`cubic-bezier(${EASE_OUT.join(', ')})`)
  })

  it('clear is the one colour keyword: see-through, in a form Motion can animate', () => {
    expect(THEME.get('--color-clear')).toBe('rgba(0, 0, 0, 0)')
  })

  it('the computed radii read only the phone screen width', () => {
    for (const name of COMPUTED) expect(varRefs(THEME.get(name) ?? '')).toEqual(['--device-screen-width'])
  })

  it('shadows use colour roles, never raw colours or primitives', () => {
    const wrong = [...THEME].filter(([name]) => name.startsWith('--shadow-')).flatMap(([name, value]) => [
      ...rawColors(value).map((color) => `${name}: ${color}`),
      ...varRefs(value).filter((ref) => !ref.startsWith('--color-') || !THEME.has(ref)).map((ref) => `${name}: ${ref}`),
    ])
    expect(wrong).toEqual([])
  })

  it('nothing else in @theme holds a colour', () => {
    const wrong = [...THEME].filter(([name, value]) =>
      !/^--(?:color|radius|shadow)-/.test(name) &&
      (rawColors(value).length > 0 || varRefs(value).some((ref) => ref.startsWith('--color-'))))
    expect(wrong).toEqual([])
  })

  it('every colour, radius and shadow token is used', () => {
    const read = new Set([
      ...SITE_STRINGS.flatMap(varRefs),
      ...varRefs(RULES_CSS),
      ...[...THEME.values()].flatMap(varRefs),
      ...classUses,
    ])
    const unused = [...THEME.keys()].filter((name) =>
      /^--(?:color|radius|shadow)-/.test(name) && !read.has(name) && !MIRRORED.test(name))
    expect(unused).toEqual([])
  })
})

describe('site code reads semantic tokens only', () => {
  it('writes no raw colour', () => {
    const found = [
      ...SOURCES.flatMap(({ file, strings }) => strings.flatMap(rawColors).map((color) => `${file}: ${color}`)),
      ...[...RULES_CSS.matchAll(COLOR_FUNCTION)].map(([color]) => `globals.css: ${color}`),
      ...CSS_DECLARATIONS.flatMap(({ property, value }) =>
        rawColors(value).filter((color) => NAMED_COLORS.has(color)).map((color) => `globals.css ${property}: ${color}`)),
    ]
    expect(found).toEqual([])
  })

  it('never reads a primitive', () => {
    const found = [
      ...SOURCES.flatMap(({ file, strings, primitiveImports }) => [
        ...strings.flatMap(varRefs).filter((ref) => PRIMITIVES.has(ref)).map((ref) => `${file}: ${ref}`),
        ...primitiveImports.map((name) => `${file}: imports ${name}`),
      ]),
      ...varRefs(RULES_CSS).filter((ref) => PRIMITIVES.has(ref)).map((ref) => `globals.css: ${ref}`),
    ]
    expect(found).toEqual([])
  })

  it('reads only variables that exist', () => {
    const known = (ref: string) => THEME.has(ref) || PRIMITIVES.has(ref) || RUNTIME_VARS.has(ref)
    const found = [
      ...SOURCES.flatMap(({ file, strings }) => strings.flatMap(varRefs).filter((ref) => !known(ref)).map((ref) => `${file}: ${ref}`)),
      ...varRefs(RULES_CSS).filter((ref) => !known(ref)).map((ref) => `globals.css: ${ref}`),
    ]
    expect(found).toEqual([])
  })

  it('builds no token or class name at runtime', () => {
    expect(SOURCES.flatMap(({ file, cutNames }) => cutNames.map((piece) => `${file}: ${piece}\${…}`))).toEqual([])
  })

  it('uses Tailwind classes that name tokens', () => {
    expect(classProblems).toEqual([])
  })

  it('times Motion through constants/animations.ts', () => {
    const found = [
      ...SOURCES.flatMap(({ file, rawTimings }) => rawTimings.map((timing) => `${file}: ${timing}`)),
      // An animated filter's blur amount: BLUR_SOFT, BLUR_REVEAL, BLUR_CLEAR.
      ...SOURCES.filter(({ file }) => file !== MOTION_TOKENS_FILE).flatMap(({ file, strings }) =>
        strings.filter((text) => /\bblur\(\s*\d/.test(text)).map((text) => `${file}: ${text}`)),
    ]
    expect(found).toEqual([])
  })

  it('times CSS transitions through motion roles', () => {
    const wrong = CSS_DECLARATIONS.filter(({ property, value }) =>
      /^(?:transition|animation)(?:-[a-z-]+)?$/.test(property) &&
      /\d(?:m?s)\b|cubic-bezier\(|\bsteps\(/.test(value))
    expect(wrong).toEqual([])
  })

  it('rounds corners in CSS through radius roles', () => {
    const wrong = CSS_DECLARATIONS.filter(({ property, value }) => {
      if (!RADIUS_PROPERTY.test(property) || /^(?:0|inherit)$/.test(value)) return false
      const ref = VAR_ONLY.exec(value)?.[1]
      return !ref || !RADIUS_ROLES.has(ref.slice('--radius-'.length))
    })
    expect(wrong).toEqual([])
  })
})

// Tailwind only emits the theme variables it sees used. A var() the site reads
// that the build left out resolves to nothing at runtime, so build the real
// stylesheet, as `next build` does, and look.
describe('the built stylesheet', () => {
  it('defines every variable the site reads', async () => {
    const { css } = await postcss([tailwindcss({ optimize: false })]).process(GLOBALS_CSS, { from: GLOBALS_PATH })
    const defined = new Set([...css.matchAll(/(--[\w-]+)\s*:/g)].map(([, name = '']) => name))
    for (const file of DEMO_CSS) {
      for (const [, name = ''] of readFileSync(path.join(SRC, file), 'utf8').matchAll(/(--[\w-]+)\s*:/g)) defined.add(name)
    }
    // Tailwind reads some optional variables of its own with a fallback
    // (--default-font-feature-settings). A fallback never excuses a token.
    const builtRefs = [...css.matchAll(/var\(\s*(--[\w-]+)\s*(,?)/g)]
      .filter(([, name = '', comma]) => !comma || /^--(?:color|radius|shadow)-/.test(name))
      .map(([, name = '']) => name)
    const read = new Set([...builtRefs, ...SITE_STRINGS.flatMap(varRefs)])
    const missing = [...read].filter((name) => !defined.has(name) && !name.startsWith('--tw-') && !RUNTIME_VARS.has(name))
    expect(missing.sort()).toEqual([])
  }, 60_000)
})
