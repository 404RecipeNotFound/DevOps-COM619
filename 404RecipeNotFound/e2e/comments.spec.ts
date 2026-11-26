import { test, expect, type Page } from '@playwright/test'

//these use the mocked auth/comment services, so no backend is needed
const signIn = async (page: Page) => {
  await page.goto('/auth')
  await page.getByPlaceholder('you@example.com').fill('test@example.com')
  await page.getByPlaceholder('Enter your password').fill('password1')
  await page.locator('form').getByRole('button', { name: 'Sign in' }).click()
  await expect(page).toHaveURL('/')
}

const postComment = async (page: Page, text: string) => {
  await page.getByLabel('Leave a comment').fill(text)
  await page.getByRole('button', { name: 'Post comment' }).click()
  await expect(page.getByRole('article').filter({ hasText: text })).toBeVisible()
}

test.describe('recipe comments', () => {
  test('signed out users are sent to sign in when they post, then brought back with their comment', async ({
    page,
  }) => {
    await page.goto('/recipes/1')
    await expect(page.getByRole('heading', { name: 'Comments' })).toBeVisible()
    await expect(page.getByText('No comments yet.')).toBeVisible()

    await page.getByLabel('Leave a comment').fill('Can I freeze this?')
    await page.getByRole('button', { name: 'Post comment' }).click()
    await expect(page).toHaveURL('/auth?redirect=/recipes/1')

    await page.getByPlaceholder('you@example.com').fill('test@example.com')
    await page.getByPlaceholder('Enter your password').fill('password1')
    await page.locator('form').getByRole('button', { name: 'Sign in' }).click()
    await expect(page).toHaveURL('/recipes/1')
    await expect(page.getByLabel('Leave a comment')).toHaveValue('Can I freeze this?')

    await page.getByRole('button', { name: 'Post comment' }).click()
    await expect(page.getByRole('article').filter({ hasText: 'Can I freeze this?' })).toBeVisible()
  })

  test('the comment icon on a recipe tile opens its comments', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('link', { name: 'Comments on Food' }).first().click()
    await expect(page).toHaveURL('/recipes/1#comments')
    await expect(page.getByRole('heading', { name: 'Comments' })).toBeVisible()
  })

  test.describe('when signed in', () => {
    test.beforeEach(async ({ page }) => {
      await signIn(page)
      await page.goto('/recipes/1')
    })

    test('can post a comment and it is kept after a refresh', async ({ page }) => {
      await postComment(page, 'Made this last night, delicious!')
      await expect(page.getByRole('heading', { name: 'Comments (1)' })).toBeVisible()
      await expect(page.getByLabel('Leave a comment')).toHaveValue('')

      await page.reload()
      await expect(page.getByText('Made this last night, delicious!')).toBeVisible()
    })

    test('can edit their comment', async ({ page }) => {
      await postComment(page, 'Needs more sugar')
      const comment = page.getByRole('article').filter({ hasText: 'Needs more sugar' })

      await comment.getByRole('button', { name: 'Edit' }).click()
      //the text moves into the edit box, so the article no longer matches hasText until it's saved
      const editBox = page.getByLabel('Edit your comment')
      await expect(editBox).toHaveValue('Needs more sugar')
      await editBox.fill('Perfect as it is')
      await page.getByRole('button', { name: 'Save', exact: true }).click()

      const edited = page.getByRole('article').filter({ hasText: 'Perfect as it is' })
      await expect(edited).toBeVisible()
      await expect(edited.getByText('edited')).toBeVisible()
      await expect(page.getByText('Needs more sugar')).toHaveCount(0)
    })

    test('can delete their comment after confirming', async ({ page }) => {
      await postComment(page, 'Delete me please')
      const comment = page.getByRole('article').filter({ hasText: 'Delete me please' })

      await comment.getByRole('button', { name: 'Delete' }).click()
      await comment.getByRole('button', { name: 'Keep it' }).click()
      await expect(comment).toBeVisible()

      await comment.getByRole('button', { name: 'Delete' }).click()
      await comment.getByRole('button', { name: 'Yes, delete' }).click()
      await expect(comment).toHaveCount(0)
      await expect(page.getByText('No comments yet.')).toBeVisible()
    })
  })
})
