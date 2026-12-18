import { test, expect, signIn, testUserId } from './fixtures'
import type { Page } from '@playwright/test'

const postComment = async (page: Page, text: string) => {
  await page.getByLabel('Leave a comment').fill(text)
  await page.getByRole('button', { name: 'Post comment' }).click()
  await expect(page.getByRole('article').filter({ hasText: text })).toBeVisible()
}

test.describe('recipe comments', () => {
  //a public recipe written by someone else
  let recipePath: string

  //opening a recipe needs an account, so every test here is signed in as someone other than the author
  test.beforeEach(async ({ page, backend }) => {
    const author = backend.addAccount({
      username: 'author',
      firstName: 'Recipe',
      surname: 'Author',
    })
    recipePath = `/recipes/${backend.addRecipe(author.uuid, { title: 'Toast' }).uuid}`
    await signIn(page)
  })

  test('shows replies under their comment, and lets you reply', async ({ page, backend }) => {
    const recipe = backend.recipes[0]!
    const question = backend.addComment(recipe.uuid, recipe.authorUuid, 'Can I use margarine?')
    await page.goto(`${recipePath}#comments`)
    //wait for the comments to load and scroll into view before clicking in them
    await expect(page.getByRole('heading', { name: 'Comments (1)' })).toBeInViewport()

    const thread = page.getByRole('article').filter({ hasText: 'Can I use margarine?' })
    await thread.getByRole('button', { name: 'Reply' }).click()
    await page.getByLabel('Reply to Recipe Author').fill('Yes, it works fine')
    await page.getByRole('button', { name: 'Reply', exact: true }).last().click()

    const replies = page.getByRole('list', { name: 'Replies to Recipe Author' })
    await expect(replies.getByText('Yes, it works fine')).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Comments (2)' })).toBeVisible()
    expect(backend.comments.map((c) => c.parentUuid)).toEqual([null, question.uuid])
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
    await expect(
      page.getByRole('link', { name: '404.recipe.not.found@spudsstuff.uk' }),
    ).toHaveAttribute(
      'href',
      `mailto:404.recipe.not.found@spudsstuff.uk?subject=${encodeURIComponent(`Report a recipe: Toast (recipe ${id})`)}`,
    )
  })

  test('the comment icon on the recipe itself opens and closes them', async ({ page, backend }) => {
    await page.goto(recipePath)
    //the home page (where signing in lands) asks for comment counts too, and those can still be on their way,
    //so only what the recipe page itself asks for counts here
    const fromRecipePage = () =>
      backend.requests.filter(
        (r) => r.path.endsWith('/comments') && !!r.headers?.referer?.includes(recipePath),
      )
    //only the owner gets the editor, and a published recipe isn't a draft
    await expect(page.getByTitle('Public', { exact: true })).toBeVisible()
    await expect(page.getByTitle('Draft', { exact: true })).toHaveCount(0)
    await expect(page.getByRole('link', { name: 'Edit recipe' })).toHaveCount(0)

    //closed to start with, and not loaded until they're wanted
    const icon = page.getByRole('button', { name: 'Comments', exact: true })
    const heading = page.getByRole('heading', { name: 'Comments' })
    await expect(icon).toHaveAttribute('aria-expanded', 'false')
    await expect(heading).toBeHidden()
    expect(fromRecipePage()).toHaveLength(0)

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
      backend.addComment(recipe.uuid, recipe.authorUuid, `Comment number ${i}.`)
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

test.describe('recipe comments as the recipe author', () => {
  test("can pin anyone's comment to the top, and delete a comment with its replies", async ({
    page,
    backend,
  }) => {
    const recipe = backend.addRecipe(testUserId(backend), { title: 'Toast' })
    const fan = backend.addAccount({ username: 'fan', firstName: 'Big', surname: 'Fan' })
    const critic = backend.addAccount({ username: 'critic', firstName: 'Food', surname: 'Critic' })
    const lovely = backend.addComment(recipe.uuid, fan.uuid, 'Lovely recipe')
    backend.addComment(recipe.uuid, critic.uuid, 'Agreed!', { parentUuid: lovely.uuid })
    const butter = backend.addComment(recipe.uuid, critic.uuid, 'Too much butter')
    backend.addComment(recipe.uuid, fan.uuid, 'I disagree', { parentUuid: butter.uuid })
    await signIn(page)
    await page.goto(`/recipes/${recipe.uuid}#comments`)
    await expect(page.getByRole('heading', { name: 'Comments (4)' })).toBeInViewport()
    const comments = page.getByRole('region', { name: /^Comments/ })
    const firstThread = comments.getByRole('article').first()
    //newest first to start with
    await expect(firstThread).toContainText('Too much butter')

    //a top-level comment's article holds its replies, so its own buttons come first
    const thread = (text: string) => comments.getByRole('article').filter({ hasText: text }).first()
    await thread('Lovely recipe').getByRole('button', { name: 'Pin' }).click()
    await expect(firstThread).toContainText('Lovely recipe')
    await expect(firstThread).toContainText('Agreed!')
    expect(backend.comments.find((c) => c.uuid === lovely.uuid)?.isPinned).toBe(true)

    await thread('Too much butter').getByRole('button', { name: 'Delete' }).first().click()
    await thread('Too much butter').getByRole('button', { name: 'Yes, delete' }).click()
    await expect(page.getByText('Too much butter')).toHaveCount(0)
    await expect(page.getByText('I disagree')).toHaveCount(0)
    await expect(page.getByRole('heading', { name: 'Comments (2)' })).toBeVisible()
    expect(backend.comments.map((c) => c.value)).toEqual(['Lovely recipe', 'Agreed!'])
  })
})

test.describe('recipe comments when signed out', () => {
  test('the comment icon on a tile sends guests to sign in, then back to the comments', async ({
    page,
    backend,
  }) => {
    const author = backend.addAccount({
      username: 'author',
      firstName: 'Recipe',
      surname: 'Author',
    })
    const recipePath = `/recipes/${backend.addRecipe(author.uuid, { title: 'Toast' }).uuid}`

    await page.goto('/')
    await page.getByRole('link', { name: 'Comments on Toast' }).first().click()
    await expect(page).toHaveURL(`/auth?redirect=${recipePath}%23comments`)

    await page.getByPlaceholder('you@example.com').fill('testuser@example.com')
    await page.getByPlaceholder('Enter your password').fill('Password1')
    await page.locator('form').getByRole('button', { name: 'Sign in' }).click()
    await expect(page).toHaveURL(`${recipePath}#comments`)

    await postComment(page, 'Can I freeze this?')
    expect(backend.comments.map((c) => c.value)).toEqual(['Can I freeze this?'])
  })
})
