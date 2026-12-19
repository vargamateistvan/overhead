import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test } from '@playwright/test'

const e2eDir = dirname(fileURLToPath(import.meta.url))
const ommTiny = readFileSync(join(e2eDir, 'fixtures', 'omm-tiny.json'), 'utf8')

test.beforeEach(async ({ context, page }) => {
  await context.grantPermissions(['geolocation'])
  await context.setGeolocation({ latitude: 47.4979, longitude: 19.0402 })

  await page.route('**/catalog/omm.json', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: ommTiny,
    }),
  )

  await page.goto('/')
})

test('sky dome loads with layer controls', async ({ page }) => {
  const dome = page.locator('svg[aria-label="Polar overhead sky dome"]')
  await expect(dome).toBeVisible({ timeout: 30_000 })

  const layers = page.getByRole('navigation', { name: 'Sky layers' })
  await expect(layers).toBeVisible()

  const stars = page.getByRole('button', { name: /^Stars/ })
  await expect(stars).toBeVisible()
  await stars.click()
  await expect(stars).toHaveAttribute('aria-pressed', 'false')
  await stars.click()
  await expect(stars).toHaveAttribute('aria-pressed', 'true')

  const aircraft = page.getByRole('button', { name: /^Aircraft/ })
  await aircraft.click()
  await expect(aircraft).toHaveAttribute('aria-pressed', 'false')
})

test('satellite layer cycles without error', async ({ page }) => {
  await expect(page.locator('svg[aria-label="Polar overhead sky dome"]')).toBeVisible({
    timeout: 30_000,
  })

  const satellites = page.getByRole('button', { name: /satellite/i })
  await satellites.click()
  await satellites.click()

  await expect(page.getByTestId('satellite-canvas')).toBeVisible()
  await expect(page.locator('#layer-satellites')).toBeVisible()
})