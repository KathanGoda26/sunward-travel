import { expect, test } from '@playwright/test'

test('search, reserve, edit an itinerary, and open it on a second device', async ({ page, browser, baseURL }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Go where the\s*sun leads/)
  await page.getByRole('search').getByLabel('Destination', { exact: true }).fill('Solhara')
  await page.getByRole('button', { name: 'Find a trip' }).click()
  await expect(page.getByRole('status')).toHaveText('2 packages')
  await page.getByRole('link', { name: 'Golden Dunes Escape', exact: true }).click()
  await page.getByRole('button', { name: 'Reserve this trip' }).click()
  const reserve = page.getByRole('dialog')
  await reserve.getByLabel('Contact name').fill('Demo Traveler')
  await reserve.getByLabel('Email address').fill('demo@example.test')
  await reserve.getByRole('button', { name: 'Confirm demo reservation' }).click()
  await expect(page.getByRole('status')).toContainText(/Reservation SW-.*is saved/)

  await page.getByRole('link', { name: 'Plan this trip' }).click()
  await page.getByRole('button', { name: 'Create itinerary' }).click()
  const firstDay = page.locator('.day-editor').first()
  await firstDay.getByRole('button', { name: 'Add activity' }).click()
  const added = firstDay.locator('.activity-editor').last()
  await added.getByLabel('Activity', { exact: true }).fill('Evening tea')
  await added.getByLabel('Cost (₹)').fill('450')
  await expect(page.locator('.budget-total')).toContainText('₹50,250')
  await page.getByRole('button', { name: 'Save itinerary' }).click()
  await expect(page.getByText('Itinerary saved.', { exact: true })).toBeVisible()
  await page.locator('main').getByRole('link', { name: 'My trips', exact: true }).click()
  await page.getByText('Sync your devices', { exact: true }).click()
  await page.getByRole('button', { name: 'Show workspace key' }).click()
  const key = await page.getByLabel('Your private workspace key').inputValue()
  const other = await browser.newContext({ viewport: { width: 390, height: 844 }, baseURL })
  try {
    const phone = await other.newPage()
    await phone.goto('/planner')
    await phone.getByText('Sync your devices', { exact: true }).click()
    await phone.getByLabel('Link an existing workspace').fill(key)
    await phone.getByRole('button', { name: 'Link workspace' }).click()
    await phone.getByRole('link', { name: 'Open itinerary' }).click()
    await expect(phone.locator('.day-editor').first().getByLabel('Activity', { exact: true }).last()).toHaveValue('Evening tea')
    await phone.locator('main').getByRole('link', { name: 'Bookings', exact: true }).click()
    await phone.getByRole('button', { name: 'Cancel reservation' }).click()
    await phone.getByRole('dialog').getByRole('button', { name: 'Cancel reservation' }).click()
    await expect(phone.getByText('Cancelled', { exact: true })).toBeVisible()
  } finally { await other.close() }
})

test('home layout fits narrow phones, tablets, and desktop screens', async ({ page }) => {
  for (const width of [320, 390, 768, 1366]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/')
    await expect(page.getByRole('heading', { name: 'Explore destinations' })).toBeVisible()
    await expect.poll(() => page.locator('.hero-photo').evaluate((photo) => photo.naturalWidth)).toBeGreaterThan(0)
    const layout = await page.evaluate(() => {
      const scrollWidth = document.documentElement.scrollWidth
      const overflowing = Array.from(document.querySelectorAll('main *'))
        .filter((node) => node.getBoundingClientRect().right > innerWidth + 1)
        .slice(0, 6).map((node) => node.getAttribute('class') || node.tagName)
      return { scrollWidth, overflowing }
    })
    expect(layout.scrollWidth, 'Elements crossing the viewport: ' + layout.overflowing.join(', ')).toBe(width)
    if (width === 390 || width === 1366) {
      await page.screenshot({ path: 'test-results/sunward-' + width + '.png' })
    }
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('button', { name: 'Open menu' }).click()
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Packages' }).click()
  await expect(page.getByRole('heading', { name: 'Travel packages', exact: true })).toBeVisible()
})
