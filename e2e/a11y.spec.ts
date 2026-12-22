import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

// Every page the sitemap lists, so a new case study is checked as soon as it's published.
test('every page in the sitemap passes axe', async ({ page, request }) => {
  const sitemap = await (await request.get('/sitemap.xml')).text()
  const paths = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => new URL(match[1]!).pathname)
  expect(paths.length).toBeGreaterThan(1)

  for (const path of paths) {
    await page.goto(path, { waitUntil: 'networkidle' })
    await page.locator('main').first().waitFor()
    // Some parts measure themselves after the first paint.
    await page.evaluate(() => new Promise((settled) => requestAnimationFrame(() => requestAnimationFrame(settled))))
    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      // Next's dev overlay, when the check runs on the dev server.
      .exclude('nextjs-portal')
      .analyze()
    expect.soft(violations.map(({ id, help, nodes }) => `${id}: ${help} (${nodes.map((node) => node.target.join(' ')).join(', ')})`), path).toEqual([])
  }
})
