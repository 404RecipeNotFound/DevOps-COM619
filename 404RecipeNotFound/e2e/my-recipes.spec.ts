import { test, expect, type Page } from '@playwright/test'

//these use the mocked auth/recipe services, so no backend is needed
const signIn = async (page: Page) => {
  await page.goto('/auth')
  await page.getByPlaceholder('you@example.com').fill('test@example.com')
  await page.getByPlaceholder('Enter your password').fill('password1')
  await page.locator('form').getByRole('button', { name: 'Sign in' }).click()
  await expect(page).toHaveURL('/')
}

//how many recipes the mock recipe service has stored, i.e. what would be in the database.
//passed as a string because this runs in the browser, and the e2e tsconfig only knows about node
const recipesInStorage = (page: Page) =>
  page.evaluate<number>(
    "Object.keys(localStorage).filter((key) => key.startsWith('recipes.')).length",
  )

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

    test('creates a draft, saves it, then publishes it', async ({ page }) => {
      await page.getByRole('link', { name: 'New recipe' }).click()
      await expect(page).toHaveURL('/recipes/new')

      //a blank form opens for the new draft
      const title = page.getByPlaceholder('e.g. Banana bread')
      await expect(title).toHaveValue('')
      await expect(page.getByRole('switch', { name: 'Public recipe' })).toHaveAttribute(
        'aria-checked',
        'true',
      )

      await title.fill('Buttered toast')
      await page.getByRole('button', { name: 'Save draft' }).click()
      await expect(page.getByRole('status')).toHaveText('Your draft has been saved.')
      await expect(
        page.getByText('Only you can see this draft until you publish it.'),
      ).toBeVisible()
      //saving gives it a real page, and back skips the blank editor and goes to the list
      //the recipe page is addressed by the recipe id alone
      await expect(page).toHaveURL(/\/recipes\/[\w-]+\?section=instructions$/)
      await page.goBack()
      await expect(page).toHaveURL('/profile/recipes')

      //it's listed as a draft
      const row = page.getByRole('listitem').filter({ hasText: 'Buttered toast' })
      await expect(row.getByText('Draft')).toBeVisible()

      //publishing needs ingredients and steps
      await row.getByRole('link', { name: 'Edit Buttered toast' }).click()
      await page.getByRole('button', { name: 'Publish' }).click()
      await expect(page.getByRole('alert')).toHaveText(
        'Add at least one ingredient before publishing.',
      )

      await page.getByRole('link', { name: 'Ingredients' }).click()
      await page.getByRole('button', { name: '+ Add ingredient' }).click()
      await page.getByPlaceholder('e.g. Plain flour').fill('Bread')
      await page.getByRole('link', { name: 'Instructions' }).click()
      await page.getByRole('button', { name: '+ Add step' }).click()
      await page.getByPlaceholder('What should the cook do?').fill('Toast the bread and butter it.')

      //and make it private while we're here
      await page.getByRole('switch', { name: 'Public recipe' }).click()
      await page.getByRole('button', { name: 'Publish' }).click()
      //published recipes show their comments too, which has its own loading status
      await expect(
        page.getByRole('status').filter({ hasText: 'Your recipe has been published.' }),
      ).toBeVisible()
      await expect(page.getByRole('heading', { name: 'Comments' })).toBeVisible()
      await expect(page.getByText('Only you can see this recipe.')).toBeVisible()

      await page.goto('/profile/recipes')
      const published = page.getByRole('listitem').filter({ hasText: 'Buttered toast' })
      await expect(published.getByText('Private')).toBeVisible()
      await expect(published.getByText('Draft')).toHaveCount(0)
    })

    test('opening and cancelling a new recipe never saves anything', async ({ page }) => {
      await page.getByRole('link', { name: 'New recipe' }).click()
      await expect(page).toHaveURL('/recipes/new')
      await page.getByRole('button', { name: 'Cancel' }).click()

      await expect(page).toHaveURL('/profile/recipes')
      await expect(page.getByText("You haven't written any recipes yet.")).toBeVisible()
      expect(await recipesInStorage(page)).toBe(0)
    })

    test('typing in a new recipe then cancelling throws it away', async ({ page }) => {
      await page.getByRole('link', { name: 'New recipe' }).click()
      await page.getByPlaceholder('e.g. Banana bread').fill('Half an idea')
      page.once('dialog', (dialog) => dialog.accept())
      await page.getByRole('button', { name: 'Cancel' }).click()

      await expect(page).toHaveURL('/profile/recipes')
      await expect(page.getByText("You haven't written any recipes yet.")).toBeVisible()
      expect(await recipesInStorage(page)).toBe(0)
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
      await expect(page).toHaveURL(/\/recipes\/[\w-]+$/)
      await page.getByRole('link', { name: 'Ingredients' }).click()
      await page.getByRole('link', { name: 'Edit recipe' }).click()
      await expect(page).toHaveURL(/\/recipes\/[\w-]+\/edit\?section=ingrediants$/)
      await page.getByRole('button', { name: 'Cancel' }).click()
      await expect(page).toHaveURL(/\/recipes\/[\w-]+\?section=ingrediants$/)
    })
  })
})
