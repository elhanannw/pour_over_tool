import { devices, expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

test.use({ timezoneId: 'UTC' })

async function expectBrewControlsInViewport(page: Page, target: number) {
  expect(await page.evaluate(() => window.scrollY)).toBe(0)
  await expect(page.getByLabel(`Scale target ${target} grams`, { exact: true })).toBeInViewport({
    ratio: 1,
  })
  await expect(page.getByLabel('Elapsed brew time', { exact: true })).toBeInViewport({ ratio: 1 })
  await expect(page.getByRole('button', { name: 'Next pour', exact: true })).toBeInViewport({
    ratio: 1,
  })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
}

for (const { name, viewport } of [
  { name: '360x640', viewport: { width: 360, height: 640 } },
  { name: 'pixel-7', viewport: devices['Pixel 7'].viewport },
]) {
  test.describe(name, () => {
    test.use({ viewport })
    for (const theme of ['light', 'dark'] as const) {
      for (const state of ['resting', 'ready'] as const) {
        test(`${theme} ${state} beans keep brew controls visible on entry and next pour`, async ({
          page,
        }, testInfo) => {
          await page.emulateMedia({ colorScheme: theme })
          await page.clock.setFixedTime(
            new Date(state === 'resting' ? '2026-01-14T12:00:00Z' : '2026-01-15T12:00:00Z'),
          )
          await page.goto('/')
          await page.getByLabel('Roast date', { exact: true }).fill('2026-01-01')
          await page.getByLabel('Roast profile', { exact: true }).selectOption('light')
          await page.getByRole('button', { name: 'Start brewing', exact: true }).click()
          await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
          const guidance = page.getByRole('group', { name: 'Brew guidance' })
          await expect(guidance).toBeInViewport({ ratio: 1 })
          await expect(guidance).toContainText('Water 95°C')
          if (state === 'resting') {
            await expect(guidance.getByText('Resting', { exact: true })).toBeVisible()
            await expect(guidance.getByText(/^Wait/)).toHaveCount(0)
          } else {
            await expect(guidance).toContainText('Wait 45s between pours')
          }
          const details = page.locator('details').filter({ hasText: 'Roast details' })
          await expect(details).not.toHaveAttribute('open')
          const screenshot = `verification/${testInfo.project.name}-${name}-${theme}-${state}`
          await page.screenshot({ path: `${screenshot}-entry.png` })
          await expectBrewControlsInViewport(page, 75)
          await page.getByRole('button', { name: 'Next pour', exact: true }).click()
          await expectBrewControlsInViewport(page, 195)
          await page.screenshot({ path: `${screenshot}-next.png` })
          await page.getByText('Roast details', { exact: true }).click()
          await expect(details.getByText('Light roast', { exact: true })).toBeVisible()
        })
      }
    }
  })
}
