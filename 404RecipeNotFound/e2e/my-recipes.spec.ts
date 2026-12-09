import { test, expect, signIn, testUser } from './fixtures'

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

    test('lists their own recipes, private ones included', async ({ page, backend }) => {
      backend.addRecipe(testUser(backend), { title: 'Secret stew', isPublic: false })
      backend.addRecipe(backend.addAccount('other'), { title: 'Not mine' })

      await page.reload()
      const row = page.getByRole('listitem').filter({ hasText: 'Secret stew' })
      await expect(row.getByText('Private')).toBeVisible()
      await expect(row.getByText('Last edited 1 Jan 2026')).toBeVisible()
      await expect(page.getByText('Not mine')).toHaveCount(0)
    })

    test('filters the list, and keeps the filter when coming back', async ({ page, backend }) => {
      const me = testUser(backend)
      backend.addRecipe(me, { title: 'Half an idea', isDraft: true })
      backend.addRecipe(me, { title: 'Summer stew' })
      const cake = backend.addRecipe(backend.addAccount('other'), { title: 'Their cake' })
      backend.addReaction(cake, me, 'favourite')
      await page.reload()

      const filters = page.getByRole('navigation', { name: 'Filter recipes' })
      const rows = page.getByRole('list', { name: 'Your recipes' }).getByRole('listitem')
      await expect(rows).toHaveCount(2)
      await filters.getByRole('link', { name: 'Drafts' }).click()
      await expect(rows).toHaveCount(1)
      await expect(rows).toContainText('Half an idea')
      await filters.getByRole('link', { name: 'Private' }).click()
      await expect(page.getByText("You don't have any private recipes.")).toBeVisible()

      //someone else's recipe can be opened but not edited
      await filters.getByRole('link', { name: 'Favourites' }).click()
      await expect(rows).toHaveCount(1)
      await expect(rows.getByRole('img', { name: 'One of your favourites' })).toBeVisible()
      await expect(rows.getByRole('link', { name: 'Edit Their cake' })).toHaveCount(0)
      await rows.getByRole('link', { name: 'Their cake' }).click()
      await expect(page).toHaveURL(`/recipes/${cake.uuid}`)
      await page.goBack()
      await expect(page).toHaveURL('/profile/recipes?show=favourites')
      await expect(rows).toContainText('Their cake')
    })

    test('saves a draft, then adds ingredients and steps and publishes it privately', async ({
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
      await expect(page).toHaveURL(/\/recipes\/[\da-f-]{36}\?section=instructions$/)
      await page.goBack()
      await expect(page).toHaveURL('/profile/recipes')

      const row = page.getByRole('listitem').filter({ hasText: 'Buttered toast' })
      await row.getByRole('link', { name: 'Edit Buttered toast' }).click()

      await page.getByRole('link', { name: 'Ingredients' }).click()
      await page.getByRole('button', { name: '+ Add ingredient' }).click()
      await page.getByPlaceholder('e.g. Caster Sugar').fill('unsalted butter')
      await page.getByPlaceholder('e.g. 200g').fill('10g')
      await page.getByRole('link', { name: 'Instructions' }).click()
      await page.getByRole('button', { name: '+ Add step' }).click()
      await page.getByPlaceholder('What should the cook do?').fill('Toast the bread and butter it.')
      await page.getByLabel('Yield').fill('2')
      await page.getByLabel('Cook (mins)').fill('3')
      await page.getByRole('switch', { name: 'Public recipe' }).click()
      await page.getByRole('button', { name: 'Publish' }).click()

      //saved recipes show their comments too, which has its own loading status
      await expect(
        page.getByRole('status').filter({ hasText: 'Your recipe has been published.' }),
      ).toBeVisible()
      await expect(page.getByText('Only you can see this recipe.')).toBeVisible()
      expect(backend.recipes[0]).toMatchObject({
        isPublic: false,
        isDraft: false,
        yield: 2,
        timeToCook: 3,
        steps: [{ instruction: 'Toast the bread and butter it.' }],
        ingredients: [{ ingredientName: 'Unsalted Butter', measurement: '10g' }],
      })

      //and it all comes back from the backend after a refresh
      await page.reload()
      await expect(page.getByText('Toast the bread and butter it.')).toBeVisible()

      await page.goto('/profile/recipes')
      const saved = page.getByRole('listitem').filter({ hasText: 'Buttered toast' })
      await expect(saved.getByText('Private')).toBeVisible()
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
      await expect(page).toHaveURL(/\/recipes\/[\da-f-]{36}$/)
      await page.getByRole('link', { name: 'Ingredients' }).click()
      await page.getByRole('link', { name: 'Edit recipe' }).click()
      await expect(page).toHaveURL(/\/recipes\/[\da-f-]{36}\/edit\?section=ingrediants$/)
      await page.getByRole('button', { name: 'Cancel' }).click()
      await expect(page).toHaveURL(/\/recipes\/[\da-f-]{36}\?section=ingrediants$/)
    })
  })
})
