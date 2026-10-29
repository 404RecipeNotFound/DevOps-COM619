import { test, expect } from '@playwright/test'

test.describe('home page', () => {
  test('loads with the app name in the title', async ({ page }) => {
    await page.goto('/')
    await expect(page).toHaveTitle('404RecipeNotFound - Home')
  })

  test('shows the header and hero', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('navigation')).toBeVisible()
    await expect(page.getByAltText('Food hero image')).toBeVisible()
  })

  test('does not show a back to home link on the home page', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('link', { name: 'Back to Home' })).toHaveCount(0)
  })
})
