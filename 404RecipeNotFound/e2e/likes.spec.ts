import { test, expect, signIn } from './fixtures'

test.describe('liking and favouriting recipes', () => {
  test.beforeEach(async ({ backend }) => {
    const author = backend.addAccount({
      username: 'author',
      firstName: 'Recipe',
      surname: 'Author',
    })
    backend.addRecipe(author.uuid, { title: 'Toast' })
  })

  test('signed out users are sent to sign in first', async ({ page, backend }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Like' }).click()

    await expect(page).toHaveURL('/auth?redirect=/')
    expect(backend.reactions).toHaveLength(0)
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
    await expect.poll(() => backend.reactions.length).toBe(1)

    await page.reload()
    await tile.getByRole('button', { name: 'Unlike' }).click()
    await expect(tile.getByRole('button', { name: 'Like' })).toBeVisible()
    await expect.poll(() => backend.reactions.length).toBe(0)
  })

  test('a favourite is saved and kept after a refresh', async ({ page, backend }) => {
    await signIn(page)
    const tile = page.getByRole('listitem').filter({ hasText: 'Toast' })

    await tile.getByRole('button', { name: 'Add to favourites' }).click()
    await expect.poll(() => backend.reactions.map((r) => r.kind)).toEqual(['favourite'])

    await page.reload()
    await expect(tile.getByRole('button', { name: 'Remove from favourites' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })
})
