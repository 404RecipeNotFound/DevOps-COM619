import { test, expect, signIn, testUserId } from './fixtures'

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

    test('lists only their own recipes, drafts and private ones included', async ({
      page,
      backend,
    }) => {
      const other = backend.addAccount({
        username: 'other',
        firstName: 'Other',
        surname: 'Cook',
      })
      backend.addRecipe(testUserId(backend), { title: 'Secret stew', isPublic: false })
      backend.addRecipe(testUserId(backend), { title: 'Half a soup', isDraft: true })
      backend.addRecipe(other.uuid, { title: 'Not mine' })

      await page.reload()
      const row = page.getByRole('listitem').filter({ hasText: 'Secret stew' })
      await expect(row.getByText('Private')).toBeVisible()
      const draft = page.getByRole('listitem').filter({ hasText: 'Half a soup' })
      await expect(draft.getByRole('link', { name: 'Edit Half a soup' })).toHaveText(
        /Continue editing/,
      )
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
      expect(backend.recipes).toMatchObject([
        { title: 'Buttered toast', isPublic: true, isDraft: true },
      ])
      //saving gives it a real page, and back skips the blank editor and goes to the list
      await expect(page).toHaveURL(/\/recipes\/[0-9a-f-]{36}\?section=instructions$/)
      await page.goBack()
      await expect(page).toHaveURL('/profile/recipes')

      const row = page.getByRole('listitem').filter({ hasText: 'Buttered toast' })
      await row.getByRole('link', { name: 'Edit Buttered toast' }).click()

      await page.getByRole('link', { name: 'Ingredients' }).click()
      await page.getByRole('button', { name: '+ Add ingredient' }).click()
      const picker = page.getByRole('dialog', { name: 'Add an ingredient' })
      await picker.getByLabel('Search ingredients').fill('butter')
      await picker.getByRole('button', { name: /^Unsalted Butter/ }).click()
      await page.getByPlaceholder('e.g. 200g').fill('1 knob')
      await page.getByRole('link', { name: 'Instructions' }).click()
      await page.getByRole('button', { name: '+ Add step' }).click()
      await page.getByPlaceholder('What should the cook do?').fill('Toast the bread and butter it.')
      await page.getByRole('switch', { name: 'Public recipe' }).click()
      //still a draft, so it saves as one
      await page.getByRole('button', { name: 'Save draft' }).click()

      await expect(page.getByRole('status')).toHaveText('Your draft has been saved.')
      await expect(page.getByTitle('Private', { exact: true })).toBeVisible()
      expect(backend.recipes[0]).toMatchObject({ isPublic: false, isDraft: true })
      expect(backend.steps.map((s) => s.instruction)).toEqual(['Toast the bread and butter it.'])
      expect(backend.recipeIngredients.map((i) => i.measurement)).toEqual(['1 knob'])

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
      await expect(page.getByTitle('Draft', { exact: true })).toBeVisible()
      await expect(page.getByTitle('Public', { exact: true })).toBeVisible()
      await expect(page.getByRole('link', { name: 'Edit recipe' })).toBeVisible()
      //no reporting your own recipe
      await expect(page.getByRole('button', { name: 'Report recipe' })).toHaveCount(0)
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

    test('deletes a recipe from the list after asking first', async ({ page, backend }) => {
      backend.addRecipe(testUserId(backend), { title: 'Burnt toast' })
      backend.addRecipe(testUserId(backend), { title: 'Jam toast' })
      await page.reload()

      await page.getByRole('button', { name: 'Delete Burnt toast' }).click()
      const modal = page.getByRole('alertdialog', { name: 'Delete this recipe?' })
      await expect(modal).toContainText('Burnt toast')
      //focus starts on the safe choice, and escape backs out
      await expect(modal.getByRole('button', { name: 'Keep it' })).toBeFocused()
      await page.keyboard.press('Escape')
      await expect(modal).toHaveCount(0)
      expect(backend.recipes).toHaveLength(2)

      await page.getByRole('button', { name: 'Delete Burnt toast' }).click()
      await modal.getByRole('button', { name: 'Delete recipe' }).click()

      await expect(page.getByRole('status')).toHaveText('"Burnt toast" has been deleted.')
      await expect(page.getByRole('listitem').filter({ hasText: 'Burnt toast' })).toHaveCount(0)
      await expect(page.getByRole('link', { name: 'Edit Jam toast' })).toBeVisible()
      expect(backend.recipes.map((r) => r.title)).toEqual(['Jam toast'])
    })

    test('deletes a recipe from the editor and goes back to the list', async ({
      page,
      backend,
    }) => {
      backend.addRecipe(testUserId(backend), { title: 'Burnt toast', isDraft: true })
      await page.reload()
      await page.getByRole('link', { name: 'Edit Burnt toast' }).click()

      await page.getByRole('button', { name: 'Delete recipe' }).click()
      await page
        .getByRole('alertdialog', { name: 'Delete this recipe?' })
        .getByRole('button', { name: 'Delete recipe' })
        .click()

      await expect(page).toHaveURL('/profile/recipes')
      await expect(page.getByRole('status')).toHaveText('"Burnt toast" has been deleted.')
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
      await expect(page).toHaveURL(/\/recipes\/[0-9a-f-]{36}$/)
      await page.getByRole('link', { name: 'Ingredients' }).click()
      await page.getByRole('link', { name: 'Edit recipe' }).click()
      await expect(page).toHaveURL(/\/recipes\/[0-9a-f-]{36}\/edit\?section=ingrediants$/)
      await page.getByRole('button', { name: 'Cancel' }).click()
      await expect(page).toHaveURL(/\/recipes\/[0-9a-f-]{36}\?section=ingrediants$/)
    })
  })
})
