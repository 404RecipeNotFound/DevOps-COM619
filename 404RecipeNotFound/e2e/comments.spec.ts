import { test, expect, signIn } from './fixtures'
import type { Page } from '@playwright/test'

const postComment = async (page: Page, text: string) => {
  await page.getByLabel('Leave a comment').fill(text)
  await page.getByRole('button', { name: 'Post comment' }).click()
  await expect(page.getByRole('article').filter({ hasText: text })).toBeVisible()
}

test.describe('recipe comments', () => {
  //a public recipe written by someone else
  let recipePath: string

  test.beforeEach(async ({ backend }) => {
    const author = backend.addAccount({
      username: 'author',
      profile: { firstName: 'Recipe', surname: 'Author' },
    })
    recipePath = `/recipes/${backend.addRecipe(author.profileId!, { title: 'Toast' }).id}`
  })

  test('signed out users are sent to sign in when they post, then brought back with their comment', async ({
    page,
    backend,
  }) => {
    await page.goto(recipePath)
    await expect(page.getByRole('heading', { name: 'Comments' })).toBeVisible()
    await expect(page.getByText('No comments yet.')).toBeVisible()

    await page.getByLabel('Leave a comment').fill('Can I freeze this?')
    await page.getByRole('button', { name: 'Post comment' }).click()
    await expect(page).toHaveURL(`/auth?redirect=${recipePath}`)

    await page.getByPlaceholder('Your username').fill('testuser')
    await page.getByPlaceholder('Enter your password').fill('Password1')
    await page.locator('form').getByRole('button', { name: 'Sign in' }).click()
    await expect(page).toHaveURL(recipePath)
    await expect(page.getByLabel('Leave a comment')).toHaveValue('Can I freeze this?')

    await page.getByRole('button', { name: 'Post comment' }).click()
    await expect(page.getByRole('article').filter({ hasText: 'Can I freeze this?' })).toBeVisible()
    expect(backend.comments.map((c) => c.value)).toEqual(['Can I freeze this?'])
  })

  test('the comment icon on a recipe tile opens its comments', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('link', { name: 'Comments on Toast' }).first().click()
    await expect(page).toHaveURL(`${recipePath}#comments`)
    await expect(page.getByRole('heading', { name: 'Comments' })).toBeVisible()
  })

  test('the comment icon on the recipe itself jumps to them, clear of the header', async ({
    page,
  }) => {
    await page.goto(recipePath)
    //only the owner gets the editor, and a published recipe isn't a draft
    await expect(page.getByRole('img', { name: 'Public', exact: true })).toBeVisible()
    await expect(page.getByRole('img', { name: 'Draft', exact: true })).toHaveCount(0)
    await expect(page.getByRole('link', { name: 'Edit recipe' })).toHaveCount(0)

    const heading = page.getByRole('heading', { name: 'Comments' })
    //twice, as it should still work after scrolling back up
    for (let i = 0; i < 2; i++) {
      await page.evaluate(() => window.scrollTo(0, 0))
      await page.getByRole('link', { name: 'View comments' }).click()
      await expect(heading).toBeInViewport()
      const header = await page.getByRole('banner').first().boundingBox()
      const box = await heading.boundingBox()
      expect(box!.y).toBeGreaterThanOrEqual(header!.y + header!.height)
    }
  })

  test.describe('when signed in', () => {
    test.beforeEach(async ({ page }) => {
      await signIn(page)
      await page.goto(recipePath)
    })

    test('can post a comment and it is kept after a refresh', async ({ page }) => {
      await postComment(page, 'Made this last night, delicious!')
      await expect(page.getByRole('heading', { name: 'Comments (1)' })).toBeVisible()
      await expect(page.getByLabel('Leave a comment')).toHaveValue('')

      await page.reload()
      const comment = page.getByRole('article').filter({ hasText: 'Made this last night' })
      await expect(comment).toBeVisible()
      await expect(comment.getByText('Test User')).toBeVisible()
    })

    test('can edit their comment', async ({ page, backend }) => {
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
      expect(backend.comments.map((c) => c.value)).toEqual(['Perfect as it is'])
    })

    test('can delete their comment after confirming', async ({ page, backend }) => {
      await postComment(page, 'Delete me please')
      const comment = page.getByRole('article').filter({ hasText: 'Delete me please' })

      await comment.getByRole('button', { name: 'Delete' }).click()
      await comment.getByRole('button', { name: 'Keep it' }).click()
      await expect(comment).toBeVisible()

      await comment.getByRole('button', { name: 'Delete' }).click()
      await comment.getByRole('button', { name: 'Yes, delete' }).click()
      await expect(comment).toHaveCount(0)
      await expect(page.getByText('No comments yet.')).toBeVisible()
      expect(backend.comments).toHaveLength(0)
    })
  })
})
