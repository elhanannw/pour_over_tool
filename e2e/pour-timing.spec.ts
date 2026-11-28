import { expect, test } from '@playwright/test'

test.use({ timezoneId: 'America/Los_Angeles' })

test('pour waits follow local-date boundaries and resting beans have no recommendation', async ({
  page,
}, testInfo) => {
  await page.clock.setFixedTime(new Date('2026-01-14T20:00:00Z'))
  await page.goto('/')
  const wait = page.getByText(/^Recommended wait between pours/)
  await expect(wait).toHaveCount(0)
  await page.getByLabel('Roast date', { exact: true }).fill('2026-01-01')
  await expect(wait).toHaveCount(0)
  await page.getByLabel('Roast profile', { exact: true }).selectOption('light')
  await expect(page.getByText('Resting', { exact: true })).toBeVisible()
  await expect(wait).toHaveCount(0)
  await page.getByRole('button', { name: 'Start brewing', exact: true }).click()
  const guidance = page.getByRole('group', { name: 'Brew guidance' })
  await expect(guidance.getByText('Resting', { exact: true })).toBeVisible()
  await expect(wait).toHaveCount(0)
  await page.getByRole('button', { name: 'Back to editor', exact: true }).click()
  for (const [date, seconds] of [
    ['2026-01-15T08:00:00Z', 45],
    ['2026-01-25T07:59:59Z', 45],
    ['2026-01-25T08:00:00Z', 30],
    ['2026-02-04T07:59:59Z', 30],
    ['2026-02-04T08:00:00Z', 20],
  ] as const) {
    await page.clock.setFixedTime(new Date(date))
    await page.evaluate(() => window.dispatchEvent(new Event('focus')))
    await expect(wait).toHaveText(`Recommended wait between pours ${seconds} seconds`)
  }
  await page.getByLabel('Roast date', { exact: true }).fill('')
  await expect(wait).toHaveCount(0)
  await page.getByLabel('Roast date', { exact: true }).fill('2026-01-01')
  await page.getByLabel('Roast profile', { exact: true }).selectOption('')
  await expect(wait).toHaveCount(0)
  await page.getByLabel('Roast profile', { exact: true }).selectOption('light')
  await expect(wait).toHaveText('Recommended wait between pours 20 seconds')
  await page.screenshot({
    path: `verification/${testInfo.project.name}-pour-timing-light.png`,
    fullPage: true,
  })
  await page.getByRole('button', { name: 'Switch to dark mode' }).click()
  await page.screenshot({
    path: `verification/${testInfo.project.name}-pour-timing-dark.png`,
    fullPage: true,
  })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.getByRole('button', { name: 'Start brewing', exact: true }).click()
  await expect(guidance).toContainText('Wait 20s between pours')
  await expect(page.getByLabel('Scale target 75 grams', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Next pour', exact: true }).click()
  await expect(page.getByLabel('Scale target 195 grams', { exact: true })).toBeVisible()
  await expect(guidance).toContainText('Wait 20s between pours')
  await page.screenshot({
    path: `verification/${testInfo.project.name}-pour-timing-brew.png`,
    fullPage: true,
  })
})

test('saved and backed-up roast details recalculate waits as beans age', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-01-25T20:00:00Z'))
  await page.goto('/')
  const wait = page.getByText(/^Recommended wait between pours/)
  await page.getByLabel('Roast date', { exact: true }).fill('2026-01-01')
  await page.getByLabel('Roast profile', { exact: true }).selectOption('light')
  await expect(wait).toHaveText('Recommended wait between pours 30 seconds')
  await page.getByRole('button', { name: 'Save recipe', exact: true }).click()
  await page.getByLabel('Recipe name', { exact: true }).fill('Freshness cup')
  await page.getByRole('dialog').getByRole('button', { name: 'Save recipe', exact: true }).click()
  await page.reload()
  await expect(wait).toHaveText('Recommended wait between pours 30 seconds')
  await page.getByRole('button', { name: 'Saved recipes', exact: true }).click()
  await expect(wait).toHaveText('Recommended wait between pours 30 seconds')
  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export backup', exact: true }).click()
  const backupPath = await (await downloadPromise).path()
  expect(backupPath).not.toBeNull()
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await expect(wait).toHaveCount(0)
  await page.getByRole('button', { name: 'Saved recipes', exact: true }).click()
  await expect(page.getByRole('article')).toHaveCount(0)
  await page.getByLabel('Import backup file').setInputFiles(backupPath!)
  await expect(wait).toHaveText('Recommended wait between pours 30 seconds')
  await page.clock.setFixedTime(new Date('2026-02-04T20:00:00Z'))
  await page.evaluate(() => window.dispatchEvent(new Event('focus')))
  await expect(wait).toHaveText('Recommended wait between pours 20 seconds')
  await page.getByRole('button', { name: 'Load recipe', exact: true }).click()
  await expect(wait).toHaveText('Recommended wait between pours 20 seconds')
  await page.getByRole('button', { name: 'Start brewing', exact: true }).click()
  await expect(page.getByRole('group', { name: 'Brew guidance' })).toContainText(
    'Wait 20s between pours',
  )
  await page.getByRole('button', { name: 'Finish brew', exact: true }).click()
  await expect(wait).toHaveText('Recommended wait between pours 20 seconds')
  await page.getByRole('button', { name: 'Save completed brew', exact: true }).click()
  await page.getByRole('button', { name: 'Back to editor', exact: true }).click()
  await page.getByRole('button', { name: 'Brew history', exact: true }).click()
  await expect(wait).toHaveText('Recommended wait between pours 20 seconds')
})
