import { test, expect, signIn, testUserProfileId } from './fixtures'

test.describe('my recipes page', () => {
  test('sends signed out users to the sign in page', async ({ page }) => {
    await page.goto('/profile/recipes')
    await expect(page).toHaveURL('/auth?redirect=/profile/recipes')
  })

  test.describe('when signed in', () => {
    test.beforeEach(async ({ page }) => {
      await signIn(page)
      await page.goto('/profile')
      await page
        .getByRole('navigation', { name: 'Account' })
        .getByRole('link', { name: 'My recipes' })
        .click()
      await expect(page).toHaveURL('/profile/recipes')
    })

    test('starts with no recipes', async ({ page }) => {
      await expect(page.getByRole('heading', { name: 'My recipes' })).toBeVisible()
      await expect(page.getByText("You haven't written any recipes yet.")).toBeVisible()
    })

    test('lists only their own recipes, private ones included', async ({ page, backend }) => {
      const other = backend.addAccount({
        username: 'other',
        profile: { firstName: 'Other', surname: 'Cook' },
      })
      backend.addRecipe(testUserProfileId(backend), { title: 'Secret stew', isPublic: false })
      backend.addRecipe(other.profileId!, { title: 'Not mine' })

      await page.reload()
      const row = page.getByRole('listitem').filter({ hasText: 'Secret stew' })
      await expect(row.getByText('Private')).toBeVisible()
      await expect(page.getByText('Not mine')).toHaveCount(0)
    })

    test('creates a recipe, then adds ingredients and steps and makes it private', async ({
      page,
      backend,
    }) => {
      await page.getByRole('link', { name: 'New recipe' }).click()
      await expect(page).toHaveURL('/recipes/new')

      //a blank form opens for the new recipe
      const title = page.getByPlaceholder('e.g. Banana bread')
      await expect(title).toHaveValue('')
      await expect(page.getByRole('switch', { name: 'Public recipe' })).toHaveAttribute(
        'aria-checked',
        'true',
      )

      await title.fill('Buttered toast')
      await page.getByRole('button', { name: 'Save draft' }).click()
      await expect(page.getByRole('status')).toHaveText('Your draft has been saved.')
      expect(backend.recipes).toMatchObject([{ title: 'Buttered toast', is_public: true }])
      //saving gives it a real page, and back skips the blank editor and goes to the list
      await expect(page).toHaveURL(/\/recipes\/\d+\?section=instructions$/)
      await page.goBack()
      await expect(page).toHaveURL('/profile/recipes')

      const row = page.getByRole('listitem').filter({ hasText: 'Buttered toast' })
      await row.getByRole('link', { name: 'Edit Buttered toast' }).click()

      await page.getByRole('link', { name: 'Ingredients' }).click()
      await page.getByRole('button', { name: '+ Add ingredient' }).click()
      await page.getByPlaceholder('e.g. Plain flour').fill('Bread')
      await page.getByRole('link', { name: 'Instructions' }).click()
      await page.getByRole('button', { name: '+ Add step' }).click()
      await page.getByPlaceholder('What should the cook do?').fill('Toast the bread and butter it.')
      await page.getByRole('switch', { name: 'Public recipe' }).click()
      await page.getByRole('button', { name: 'Save changes' }).click()

      //saved recipes show their comments too, which has its own loading status
      await expect(
        page.getByRole('status').filter({ hasText: 'Your recipe has been saved.' }),
      ).toBeVisible()
      await expect(page.getByRole('img', { name: 'Private', exact: true })).toBeVisible()
      expect(backend.recipes[0]?.is_public).toBe(false)
      expect(backend.steps.map((s) => s.instruction)).toEqual(['Toast the bread and butter it.'])
      expect(backend.ingredients.map((i) => i.name)).toEqual(['Bread'])

      //and it all comes back from the backend after a refresh
      await page.reload()
      await expect(page.getByText('Toast the bread and butter it.')).toBeVisible()

      await page.goto('/profile/recipes')
      const saved = page.getByRole('listitem').filter({ hasText: 'Buttered toast' })
      await expect(saved.getByText('Private')).toBeVisible()
    })

    test('a saved draft shows a banner that fades away, and its icons on the hero', async ({
      page,
    }) => {
      await page.getByRole('link', { name: 'New recipe' }).click()
      await page.getByPlaceholder('e.g. Banana bread').fill('Jam toast')
      await page.getByRole('button', { name: 'Save draft' }).click()

      const banner = page.getByText('Your draft has been saved.')
      await expect(banner).toBeVisible()
      await expect(page.getByRole('img', { name: 'Draft', exact: true })).toBeVisible()
      await expect(page.getByRole('img', { name: 'Public', exact: true })).toBeVisible()
      await expect(page.getByRole('link', { name: 'Edit recipe' })).toBeVisible()
      //no reporting your own recipe
      await expect(page.getByRole('link', { name: 'Report recipe' })).toHaveCount(0)
      //drafts don't have comments
      await expect(page.getByRole('button', { name: 'Comments' })).toHaveCount(0)

      await expect(banner).toHaveCount(0, { timeout: 8000 })
    })

    test('opening and cancelling a new recipe never saves anything', async ({ page, backend }) => {
      await page.getByRole('link', { name: 'New recipe' }).click()
      await expect(page).toHaveURL('/recipes/new')
      await page.getByRole('button', { name: 'Cancel' }).click()

      await expect(page).toHaveURL('/profile/recipes')
      await expect(page.getByText("You haven't written any recipes yet.")).toBeVisible()
      expect(backend.recipes).toHaveLength(0)
    })

    test('typing in a new recipe then cancelling throws it away', async ({ page, backend }) => {
      await page.getByRole('link', { name: 'New recipe' }).click()
      await page.getByPlaceholder('e.g. Banana bread').fill('Half an idea')
      page.once('dialog', (dialog) => dialog.accept())
      await page.getByRole('button', { name: 'Cancel' }).click()

      await expect(page).toHaveURL('/profile/recipes')
      await expect(page.getByText("You haven't written any recipes yet.")).toBeVisible()
      expect(backend.recipes).toHaveLength(0)
    })

    test('cancel goes back to whichever page opened the editor', async ({ page }) => {
      await page.getByRole('link', { name: 'New recipe' }).click()
      await page.getByPlaceholder('e.g. Banana bread').fill('Jam toast')
      await page.getByRole('button', { name: 'Save draft' }).click()
      await expect(page.getByRole('status')).toHaveText('Your draft has been saved.')

      //opened from My recipes, and switching section doesn't change where cancel goes
      await page.goto('/profile/recipes')
      await page.getByRole('link', { name: 'Edit Jam toast' }).click()
      await page.getByRole('link', { name: 'Ingredients' }).click()
      await page.getByRole('link', { name: 'Gallery' }).click()
      await page.getByRole('button', { name: 'Cancel' }).click()
      await expect(page).toHaveURL('/profile/recipes')
      //and it was saved, so it's kept
      await expect(page.getByRole('link', { name: 'Edit Jam toast' })).toBeVisible()

      //opened from the recipe page
      await page.getByRole('link', { name: 'Jam toast', exact: true }).click()
      await expect(page).toHaveURL(/\/recipes\/\d+$/)
      await page.getByRole('link', { name: 'Ingredients' }).click()
      await page.getByRole('link', { name: 'Edit recipe' }).click()
      await expect(page).toHaveURL(/\/recipes\/\d+\/edit\?section=ingrediants$/)
      await page.getByRole('button', { name: 'Cancel' }).click()
      await expect(page).toHaveURL(/\/recipes\/\d+\?section=ingrediants$/)
    })
  })
})
