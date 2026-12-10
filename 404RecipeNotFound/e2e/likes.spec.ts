import { test, expect, signIn } from './fixtures'

test.describe('liking recipes', () => {
  test.beforeEach(async ({ backend }) => {
    backend.addReactionType('Like')
    const author = backend.addAccount({
      username: 'author',
      profile: { firstName: 'Recipe', surname: 'Author' },
    })
    backend.addRecipe(author.profileId!, { title: 'Toast' })
  })

  test('signed out users are sent to sign in first', async ({ page, backend }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Like' }).click()

    await expect(page).toHaveURL('/auth?redirect=/')
    expect(backend.recipeReactions).toHaveLength(0)
  })

  test('a like is saved, kept after a refresh, and can be taken back', async ({
    page,
    backend,
  }) => {
    await signIn(page)
    const tile = page.getByRole('listitem').filter({ hasText: 'Toast' })

    await tile.getByRole('button', { name: 'Like' }).click()
    await expect(tile.getByRole('button', { name: 'Unlike' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await expect.poll(() => backend.recipeReactions.length).toBe(1)

    await page.reload()
    await tile.getByRole('button', { name: 'Unlike' }).click()
    await expect(tile.getByRole('button', { name: 'Like' })).toBeVisible()
    await expect.poll(() => backend.recipeReactions.length).toBe(0)
  })
})
