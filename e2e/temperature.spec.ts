import { expect, test } from '@playwright/test'

test('water temperature follows the roast profile through saving, brewing and backups', async ({
  page,
}, testInfo) => {
  await page.goto('/')
  const recommendation = page.getByText(/^Recommended water temperature/)
  await expect(recommendation).toHaveCount(0)
  for (const [profile, temperature] of [
    ['light', '95°C'],
    ['medium-light', '93°C'],
    ['medium', '91°C'],
    ['medium-dark', '89°C'],
    ['dark', '85°C'],
  ]) {
    await page.getByLabel('Roast profile', { exact: true }).selectOption(profile)
    await expect(recommendation).toHaveText(`Recommended water temperature ${temperature}`)
  }
  await page.getByLabel('Roast profile', { exact: true }).selectOption('')
  await expect(recommendation).toHaveCount(0)
  await page.getByLabel('Roast profile', { exact: true }).selectOption('medium-light')
  await page.reload()
  await expect(recommendation).toHaveText('Recommended water temperature 93°C')
  for (const theme of ['light', 'dark']) {
    if (theme === 'dark') await page.getByRole('button', { name: 'Switch to dark mode' }).click()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await page.screenshot({
      path: `verification/${testInfo.project.name}-temperature-${theme}.png`,
      fullPage: true,
    })
  }
  await page.getByRole('button', { name: 'Save recipe', exact: true }).click()
  await page.getByLabel('Recipe name', { exact: true }).fill('Temperature cup')
  await page.getByRole('dialog').getByRole('button', { name: 'Save recipe', exact: true }).click()
  await page.getByRole('button', { name: 'Saved recipes', exact: true }).click()
  await expect(recommendation).toHaveText('Recommended water temperature 93°C')
  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export backup', exact: true }).click()
  const backupPath = await (await downloadPromise).path()
  expect(backupPath).not.toBeNull()
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await expect(recommendation).toHaveCount(0)
  await page.getByRole('button', { name: 'Saved recipes', exact: true }).click()
  await expect(page.getByRole('article')).toHaveCount(0)
  await page.getByLabel('Import backup file').setInputFiles(backupPath!)
  await expect(recommendation).toHaveText('Recommended water temperature 93°C')
  await page.getByRole('button', { name: 'Load recipe', exact: true }).click()
  await expect(recommendation).toHaveText('Recommended water temperature 93°C')
  await page.getByRole('button', { name: 'Start brewing', exact: true }).click()
  await expect(page.getByRole('group', { name: 'Brew guidance' })).toContainText('Water 93°C')
  await page.screenshot({
    path: `verification/${testInfo.project.name}-temperature-brew.png`,
    fullPage: true,
  })
  await page.getByRole('button', { name: 'Finish brew', exact: true }).click()
  await expect(recommendation).toHaveText('Recommended water temperature 93°C')
  await page.getByRole('button', { name: 'Save completed brew', exact: true }).click()
  await page.getByRole('button', { name: 'Back to editor', exact: true }).click()
  await page.getByRole('button', { name: 'Brew history', exact: true }).click()
  await expect(recommendation).toHaveText('Recommended water temperature 93°C')
})
