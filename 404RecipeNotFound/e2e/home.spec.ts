import { test, expect, signIn } from './fixtures'

test.describe('home page', () => {
  test('loads with the app name in the title', async ({ page }) => {
    await page.goto('/')
    await expect(page).toHaveTitle('404RecipeNotFound - Home')
  })

  test('shows the header and hero', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('navigation')).toBeVisible()
    await expect(page.getByAltText('Food hero')).toBeVisible()
  })

  test('does not show a back to home link on the home page', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('link', { name: 'Back to Home' })).toHaveCount(0)
  })

  test('lists the recipes from the backend, with their counts', async ({ page, backend }) => {
    const author = backend.addAccount('author')
    const bread = backend.addRecipe(author, {
      title: 'Banana bread',
      description: 'Moist and sweet.',
    })
    backend.addRecipe(author, { title: 'Hidden', isPublic: false })
    backend.addComment(bread, author, 'Enjoy!')

    await signIn(page)
    const tile = page.getByRole('article').filter({ hasText: 'Banana bread' })
    await expect(tile.getByText('Moist and sweet.')).toBeVisible()
    await expect(tile.getByRole('link', { name: 'Comments on Banana bread' })).toHaveText('1')
    await expect(page.getByText('Hidden')).toHaveCount(0)
  })

  test('saves likes and favourites', async ({ page, backend }) => {
    backend.addRecipe(backend.addAccount('author'), { title: 'Banana bread' })
    await signIn(page)

    await page.getByRole('button', { name: 'Like', exact: true }).click()
    await page.getByRole('button', { name: 'Add to favourites' }).click()
    await expect.poll(() => backend.reactions.map((r) => r.type)).toEqual(['like', 'favourite'])

    await page.reload()
    await expect(page.getByRole('button', { name: 'Unlike' })).toHaveText('1')
    await page.getByRole('button', { name: 'Remove from favourites' }).click()
    await expect.poll(() => backend.reactions.map((r) => r.type)).toEqual(['like'])
  })

  test('shows an empty state when there are no recipes', async ({ page }) => {
    await signIn(page)
    await expect(page.getByText('No recipes have been shared yet.')).toBeVisible()
  })

  test('asks guests to sign in, unless the backend lets them see recipes', async ({
    page,
    backend,
  }) => {
    backend.addRecipe(backend.addAccount('author'), { title: 'Banana bread' })
    await page.goto('/')
    await expect(page.getByText('Sign in to see the recipes people have shared.')).toBeVisible()

    backend.guestsCanRead = true
    await page.reload()
    await expect(page.getByRole('article').filter({ hasText: 'Banana bread' })).toBeVisible()
  })
})
