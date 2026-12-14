import { test, expect, signIn, testUserId } from './fixtures'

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

    test('asks for a public recipe before there are any stats', async ({ page, backend }) => {
      //private recipes can't be liked, so they don't count
      backend.addRecipe(testUserId(backend), { title: 'Secret stew', isPublic: false })
      await page.goto('/profile/stats')
      await expect(page.getByText('Your stats will appear here')).toBeVisible()
      await page.getByRole('link', { name: 'Go to my recipes' }).click()
      await expect(page).toHaveURL('/profile/recipes')
    })

    test('shows the most liked recipe, totals and the daily chart', async ({ page, backend }) => {
      const toast = backend.addRecipe(testUserId(backend), { title: 'Buttered toast' })
      backend.addReaction(toast.uuid, backend.addAccount({ username: 'fan' }).uuid, 'like')
      await page.goto('/profile/stats')

      await expect(page.getByRole('heading', { name: 'Likes in the last 15 days' })).toBeVisible()
      await expect(page.getByText('Total likes')).toBeVisible()
      await expect(
        page.getByRole('list', { name: 'Likes per day' }).getByRole('listitem'),
      ).toHaveCount(15)

      const top = page.getByRole('region', { name: 'Your most loved recipe' })
      await top.getByRole('link', { name: 'Buttered toast' }).click()
      await expect(page).toHaveURL(`/recipes/${toast.uuid}`)
    })
  })
})
