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
      firstName: 'Recipe',
      surname: 'Author',
    })
    recipePath = `/recipes/${backend.addRecipe(author.id, { title: 'Toast' }).uuid}`
  })

  test('signed out users are sent to sign in when they post, then brought back with their comment', async ({
    page,
    backend,
  }) => {
    await page.goto(recipePath)
    await page.getByRole('button', { name: 'Comments', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Comments' })).toBeVisible()
    await expect(page.getByText('No comments yet.')).toBeVisible()

    await page.getByLabel('Leave a comment').fill('Can I freeze this?')
    await page.getByRole('button', { name: 'Post comment' }).click()
    await expect(page).toHaveURL(`/auth?redirect=${recipePath}%23comments`)

    await page.getByPlaceholder('you@example.com').fill('testuser@example.com')
    await page.getByPlaceholder('Enter your password').fill('Password1')
    await page.locator('form').getByRole('button', { name: 'Sign in' }).click()
    await expect(page).toHaveURL(`${recipePath}#comments`)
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

  test('someone else can report the recipe by email', async ({ page }) => {
    await page.goto(recipePath)
    const id = recipePath.split('/').pop()
    //the flag opens a note with the address to report to, like the comment section's banner
    await page.getByRole('button', { name: 'Report recipe' }).click()
    await expect(page.getByRole('link', { name: '404.recipe.not.found@spudsstuff.uk' })).toHaveAttribute(
      'href',
      `mailto:404.recipe.not.found@spudsstuff.uk?subject=${encodeURIComponent(`Report a recipe: Toast (recipe ${id})`)}`,
    )
  })

  test('the comment icon on the recipe itself opens and closes them', async ({ page, backend }) => {
    await page.goto(recipePath)
    //only the owner gets the editor, and a published recipe isn't a draft
    await expect(page.getByTitle('Public', { exact: true })).toBeVisible()
    await expect(page.getByTitle('Draft', { exact: true })).toHaveCount(0)
    await expect(page.getByRole('link', { name: 'Edit recipe' })).toHaveCount(0)

    //closed to start with, and not loaded until they're wanted
    const icon = page.getByRole('button', { name: 'Comments', exact: true })
    const heading = page.getByRole('heading', { name: 'Comments' })
    await expect(icon).toHaveAttribute('aria-expanded', 'false')
    await expect(heading).toBeHidden()
    expect(backend.requests.filter((r) => r.path.endsWith('/comments'))).toHaveLength(0)

    await icon.click()
    await expect(icon).toHaveAttribute('aria-expanded', 'true')
    await expect(heading).toBeInViewport()
    await page.getByLabel('Leave a comment').fill('Half a thought')

    await icon.click()
    await expect(icon).toHaveAttribute('aria-expanded', 'false')
    await expect(heading).toBeHidden()

    //what they were writing is still there
    await icon.click()
    await expect(page.getByLabel('Leave a comment')).toHaveValue('Half a thought')
  })

  test('the button at the end of the recipe opens them, and swaps for one that hides them', async ({
    page,
  }) => {
    await page.goto(recipePath)
    const show = page.getByRole('button', { name: 'Show comments' })
    const hide = page.getByRole('button', { name: 'Hide comments' })
    const icon = page.getByRole('button', { name: 'Comments', exact: true })

    await show.click()
    await expect(page.getByRole('heading', { name: 'Comments' })).toBeInViewport()
    await expect(show).toHaveCount(0)
    await expect(icon).toHaveAttribute('aria-expanded', 'true')
    await expect(page.locator('#comments')).toBeFocused()

    await hide.click()
    await expect(page.getByRole('heading', { name: 'Comments' })).toBeHidden()
    await expect(icon).toHaveAttribute('aria-expanded', 'false')
    await expect(show).toBeFocused()
    await expect(show).toBeInViewport()
  })

  test('closing comments opened from a link keeps them closed after a refresh', async ({
    page,
  }) => {
    await page.goto(`${recipePath}#comments`)
    const heading = page.getByRole('heading', { name: 'Comments' })
    await expect(heading).toBeVisible()

    await page.getByRole('button', { name: 'Comments', exact: true }).click()
    await expect(heading).toBeHidden()
    await expect(page).toHaveURL(recipePath)
    await page.reload()
    await expect(page.getByRole('button', { name: 'Comments', exact: true })).toBeVisible()
    await expect(heading).toBeHidden()
  })

  test('shows 50 comments at a time as the reader scrolls', async ({ page, backend }) => {
    const recipe = backend.recipes[0]!
    for (let i = 1; i <= 120; i++) {
      backend.comments.push({
        uuid: `00000000-0000-4000-9000-${String(i).padStart(12, '0')}`,
        recipe_uuid: recipe.uuid,
        author_uuid: recipe.author_uuid,
        value: `Comment number ${i}.`,
        is_pinned: false,
        created_at: '2026-12-01T00:00:00Z',
        last_modified: '2026-12-01T00:00:00Z',
      })
    }
    await page.goto(recipePath)
    await page.getByRole('button', { name: 'Comments', exact: true }).click()

    //scrolled up to the comments, stopping clear of the sticky header
    const heading = page.getByRole('heading', { name: 'Comments (120)' })
    const header = (await page.getByRole('banner').first().boundingBox())!
    await expect.poll(async () => (await heading.boundingBox())!.y).toBeLessThan(250)
    expect((await heading.boundingBox())!.y).toBeGreaterThanOrEqual(header.height)

    const comments = page.locator('#comments article')
    await expect(comments).toHaveCount(50)
    await expect(comments.first()).toContainText('Comment number 120.')

    await comments.last().scrollIntoViewIfNeeded()
    await expect(comments).toHaveCount(100)
    await comments.last().scrollIntoViewIfNeeded()
    await expect(comments).toHaveCount(120)
    await expect(comments.last()).toContainText('Comment number 1.')

    //hide follows them down the list, and leaves them at the end of the recipe
    await comments.last().scrollIntoViewIfNeeded()
    await expect(page.getByRole('button', { name: 'Hide comments' })).toBeInViewport()
    await page.getByRole('button', { name: 'Hide comments' }).click()
    await expect(page.getByRole('button', { name: 'Show comments' })).toBeInViewport()
  })

  test.describe('when signed in', () => {
    test.beforeEach(async ({ page }) => {
      await signIn(page)
      await page.goto(`${recipePath}#comments`)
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
