import { test, expect } from './fixtures'

test.describe('home page', () => {
  test('loads with the app name in the title', async ({ page }) => {
    await page.goto('/')
    await expect(page).toHaveTitle('404RecipeNotFound - Home')
  })

  test('asks search engines not to index the site', async ({ page, request }) => {
    await page.goto('/')
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      'content',
      'noindex, nofollow',
    )

    const robots = await request.get('/robots.txt')
    expect(robots.ok()).toBe(true)
    expect(await robots.text()).toMatch(/User-agent: \*\s+Disallow: \/$/m)
  })

  test('shows the header and hero', async ({ page }) => {
    await page.goto('/')
    //the footer has its own navigation too, so look inside the header
    await expect(page.getByRole('banner').getByRole('navigation')).toBeVisible()
    await expect(page.getByAltText('Food hero')).toBeVisible()
  })

  test('does not show a back to home link on the home page', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('link', { name: 'Back to Home' })).toHaveCount(0)
  })

  test('lists the public, published recipes from the backend', async ({ page, backend }) => {
    const author = backend.addAccount({
      username: 'author',
      firstName: 'Recipe',
      surname: 'Author',
    })
    backend.addRecipe(author.uuid, { title: 'Banana bread', description: 'Moist and sweet.' })
    backend.addRecipe(author.uuid, { title: 'Hidden', isPublic: false })
    backend.addRecipe(author.uuid, { title: 'Unfinished', isDraft: true })

    await page.goto('/')
    const tile = page.getByRole('article').filter({ hasText: 'Banana bread' })
    await expect(tile.getByText('Moist and sweet.')).toBeVisible()
    await expect(page.getByText('Hidden')).toHaveCount(0)
    await expect(page.getByText('Unfinished')).toHaveCount(0)
  })

  test('shows an empty state when there are no recipes', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByText('No recipes have been shared yet.')).toBeVisible()
  })
})
