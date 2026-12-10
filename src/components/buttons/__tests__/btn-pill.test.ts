import { describe, expect, it } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'

// Every pill button takes its size from `btn-pill` (globals.css): 44px tall,
// 16px each side, in one place so the buttons can't drift apart. A class list
// that sets the 44px height and its own side padding is a pill sizing itself.
// Site code only: each live demo's own UI (src/demos/<id>/**) follows that
// project's design system.

const SRC = path.resolve(process.cwd(), 'src')

function filesIn(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name)
    return entry.isDirectory() ? filesIn(full) : [full]
  })
}

const SITE_FILES = filesIn(SRC)
  .map((file) => path.relative(SRC, file).replaceAll('\\', '/'))
  .filter((file) => /\.[jt]sx?$/.test(file) && !/^demos\/[^/]+\//.test(file) && !file.includes('__tests__/'))

// The class (without its variant, so `lg:px-4` counts) of every word in every
// quoted or template string.
const classLists = (text: string) =>
  [...text.matchAll(/(["'`])((?:(?!\1)[^\\]|\\.)*)\1/g)].map(([, , body = '']) =>
    body.split(/\s+/).map((word) => word.slice(word.lastIndexOf(':') + 1)))

describe('btn-pill', () => {
  it('is 44px tall with 16px each side', () => {
    const css = readFileSync(path.join(SRC, 'app/globals.css'), 'utf8')
    expect(css).toMatch(/@utility btn-pill \{\s*@apply h-11 px-4;\s*\}/)
  })

  it('sizes every pill button: none sets the 44px height and its own side padding', () => {
    const selfSized = SITE_FILES.flatMap((file) =>
      classLists(readFileSync(path.join(SRC, file), 'utf8'))
        .filter((classes) => classes.includes('h-11') && classes.some((c) => /^px-/.test(c)))
        .map((classes) => `${file}: ${classes.join(' ')}`))
    expect(selfSized).toEqual([])
  })

  it("is Button's pill size, and its default", () => {
    const button = readFileSync(path.join(SRC, 'components/buttons/Button.tsx'), 'utf8')
    expect(button).toMatch(/\bpill:\s*'btn-pill'/)
    expect(button).toMatch(/\bsize = 'pill'/)
  })

  it('is used by the pill buttons, through Button', () => {
    const users = SITE_FILES.filter((file) => /<Button\b/.test(readFileSync(path.join(SRC, file), 'utf8')))
    expect(users).toEqual(expect.arrayContaining([
      'components/booking/BookingButton.tsx',
      'components/buttons/TestimonialsButton.tsx',
      'components/buttons/CopyEmailButton.tsx',
      'components/buttons/SpotlightButton.tsx',
      'components/buttons/BackToTop.tsx',
      'components/auth/PasswordGate.tsx',
      'demos/LiveDemo.tsx',
    ]))
  })
})
