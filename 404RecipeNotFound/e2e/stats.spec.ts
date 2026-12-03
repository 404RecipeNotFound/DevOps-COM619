import { test, expect, type Page } from '@playwright/test'

//these use the mocked auth/recipe/stats services, so no backend is needed
const signIn = async (page: Page) => {
  await page.goto('/auth')
  await page.getByPlaceholder('you@example.com').fill('test@example.com')
  await page.getByPlaceholder('Enter your password').fill('password1')
  await page.locator('form').getByRole('button', { name: 'Sign in' }).click()
  await expect(page).toHaveURL('/')
}

//publishes a public recipe through the editor, so the stats page has something to show
const publishRecipe = async (page: Page, title: string) => {
  await page.goto('/recipes/new')
  await page.getByPlaceholder('e.g. Banana bread').fill(title)
  await page.getByRole('link', { name: 'Ingredients' }).click()
  await page.getByRole('button', { name: '+ Add ingredient' }).click()
  await page.getByPlaceholder('e.g. Plain flour').fill('Bread')
  await page.getByRole('link', { name: 'Instructions' }).click()
  await page.getByRole('button', { name: '+ Add step' }).click()
  await page.getByPlaceholder('What should the cook do?').fill('Toast it.')
  await page.getByRole('button', { name: 'Publish' }).click()
  await expect(
    page.getByRole('status').filter({ hasText: 'Your recipe has been published.' }),
  ).toBeVisible()
}

test.describe('my stats page', () => {
  test('sends signed out users to the sign in page', async ({ page }) => {
    await page.goto('/profile/stats')
    await expect(page).toHaveURL('/auth?redirect=/profile/stats')
  })

  test.describe('when signed in', () => {
    test.beforeEach(async ({ page }) => {
      await signIn(page)
    })

    test('is linked from the profile sidebar instead of settings', async ({ page }) => {
      await page.goto('/profile')
      const nav = page.getByRole('navigation', { name: 'Account' })
      await expect(nav.getByText('Settings')).toHaveCount(0)

      await nav.getByRole('link', { name: 'My stats' }).click()
      await expect(page).toHaveURL('/profile/stats')
      await expect(page.getByRole('heading', { name: 'My stats' })).toBeVisible()
    })

    test('asks for a published recipe before there are any stats', async ({ page }) => {
      await page.goto('/profile/stats')
      await expect(page.getByText('Your stats will appear here')).toBeVisible()
      await page.getByRole('link', { name: 'Go to my recipes' }).click()
      await expect(page).toHaveURL('/profile/recipes')
    })

    test('shows the most liked recipe, totals and the daily chart', async ({ page }) => {
      await publishRecipe(page, 'Buttered toast')
      await page.goto('/profile/stats')

      await expect(page.getByRole('heading', { name: 'Likes in the last 15 days' })).toBeVisible()
      await expect(page.getByText('Total likes')).toBeVisible()
      await expect(
        page.getByRole('list', { name: 'Likes per day' }).getByRole('listitem'),
      ).toHaveCount(15)

      const top = page.getByRole('region', { name: 'Your most loved recipe' })
      await top.getByRole('link', { name: 'Buttered toast' }).click()
      await expect(page).toHaveURL(/\/recipes\/[\w-]+$/)
    })
  })
})
