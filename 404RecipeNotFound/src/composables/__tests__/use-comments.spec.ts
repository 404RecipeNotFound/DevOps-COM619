import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { clearSession, refreshSession } from '@/auth'
import {
  useComments,
  useCommentForm,
  validateComment,
  COMMENT_MAX_LENGTH,
  COMMENTS_PER_PAGE,
} from '@/composables/use-comments'
import { OTHER_AUTHOR_NAME } from '@/services/comment-service'
import { addSignedInChef, useFakeBackend } from '@/testing/use-fake-backend'
import type { FakeBackend } from '@/testing/fake-backend'

describe('validateComment', () => {
  it('rejects empty and whitespace only comments', () => {
    expect(validateComment('')).toBe('Please write a comment first.')
    expect(validateComment('   ')).toBe('Please write a comment first.')
  })

  it('rejects comments over the length limit', () => {
    expect(validateComment('a'.repeat(COMMENT_MAX_LENGTH))).toBe('')
    expect(validateComment('a'.repeat(COMMENT_MAX_LENGTH + 1))).toBe(
      `Comments must be ${COMMENT_MAX_LENGTH} characters or fewer.`,
    )
  })
})

describe('useComments composable', () => {
  let backend: FakeBackend
  let recipeId: string
  let otherRecipeId: string

  //signs in on the fake backend and loads that into the page's session, like signing in for real
  const signInAs = async (username: string) => {
    if (!backend.accounts.some((a) => a.username === username)) addSignedInChef(backend, username)
    backend.signIn(username)
    await refreshSession()
  }

  beforeEach(() => {
    setActivePinia(createPinia())
    clearSession()
    backend = useFakeBackend()
    const author = backend.addAccount({
      username: 'author',
      profile: { firstName: 'Recipe', surname: 'Author' },
    })
    recipeId = String(backend.addRecipe(author.profileId!, { title: 'Toast' }).id)
    otherRecipeId = String(backend.addRecipe(author.profileId!, { title: 'Jam' }).id)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('loads an empty list for a recipe with no comments', async () => {
    const { comments, loading, error, load } = useComments(recipeId)
    await load()

    expect(comments.value).toEqual([])
    expect(loading.value).toBe(false)
    expect(error.value).toBe('')
  })

  it('adds a comment as the signed in user, newest first, and keeps it after a reload', async () => {
    await signInAs('chef')
    const { comments, addComment, isOwnComment } = useComments(recipeId)

    await addComment('First!')
    await addComment('Second')

    expect(comments.value.map((c) => c.body)).toEqual(['Second', 'First!'])
    expect(comments.value[0]).toMatchObject({ recipeId, authorName: 'Chef John' })
    expect(isOwnComment(comments.value[0]!)).toBe(true)

    const reloaded = useComments(recipeId)
    await reloaded.load()
    expect(reloaded.comments.value.map((c) => c.body)).toEqual(['Second', 'First!'])
    expect(backend.comments.map((c) => c.value)).toEqual(['First!', 'Second'])
  })

  it('a new comment does not push the last one shown off the end', async () => {
    await signInAs('chef')
    const { visibleComments, hasMore, addComment } = useComments(recipeId)
    for (let i = 1; i <= COMMENTS_PER_PAGE + 1; i++) await addComment(`Comment ${i}`)

    expect(visibleComments.value[0]?.body).toBe(`Comment ${COMMENTS_PER_PAGE + 1}`)
    expect(visibleComments.value[COMMENTS_PER_PAGE]?.body).toBe('Comment 1')
    expect(hasMore.value).toBe(false)
  })

  it('keeps comments separate for each recipe', async () => {
    await signInAs('chef')
    await useComments(recipeId).addComment('On recipe one')

    const other = useComments(otherRecipeId)
    await other.load()
    expect(other.comments.value).toEqual([])
  })

  it('edits a comment and marks it as edited', async () => {
    await signInAs('chef')
    const { comments, addComment, editComment } = useComments(recipeId)
    await addComment('Too much salt')

    await editComment(comments.value[0]!.id, 'Just the right amount of salt')

    expect(comments.value[0]!.body).toBe('Just the right amount of salt')
    expect(comments.value[0]!.updatedAt).toBeTruthy()
  })

  it('deletes a comment', async () => {
    await signInAs('chef')
    const { comments, addComment, removeComment } = useComments(recipeId)
    await addComment('Delete me')

    await removeComment(comments.value[0]!.id)

    expect(comments.value).toEqual([])
    expect(backend.comments).toEqual([])
  })

  it('only lets the author edit their comment, and shows a stand-in name for other people', async () => {
    await signInAs('chef')
    await useComments(recipeId).addComment('Mine')

    await signInAs('someone')
    const { comments, load, editComment, isOwnComment } = useComments(recipeId)
    await load()

    expect(comments.value[0]!.authorName).toBe(OTHER_AUTHOR_NAME)
    expect(isOwnComment(comments.value[0]!)).toBe(false)
    await expect(editComment(comments.value[0]!.id, 'Not mine')).rejects.toThrow(
      'You can only change your own comments.',
    )
    expect(comments.value[0]!.body).toBe('Mine')
  })

  it('needs the user to be signed in to comment', async () => {
    const { addComment } = useComments(recipeId)
    await expect(addComment('Hello')).rejects.toThrow('You need to be signed in to do that.')
  })

  it('needs a profile before commenting', async () => {
    backend.addAccount({ username: 'newbie' })
    await signInAs('newbie')

    const { addComment } = useComments(recipeId)
    await expect(addComment('Hello')).rejects.toThrow(
      'Please set up your profile before commenting.',
    )
  })
})

describe('useCommentForm composable', () => {
  it('does not call the action when the comment is invalid', async () => {
    let called = false
    const { body, error, submit } = useCommentForm(async () => {
      called = true
    })

    body.value = '   '
    await submit()

    expect(error.value).toBe('Please write a comment first.')
    expect(called).toBe(false)
  })

  it('passes the trimmed comment to the action and clears the box when asked', async () => {
    let received = ''
    const { body, error, submit } = useCommentForm(
      async (text) => {
        received = text
      },
      { clearOnSubmit: true },
    )

    body.value = '  Lovely bake  '
    await submit()

    expect(received).toBe('Lovely bake')
    expect(error.value).toBe('')
    expect(body.value).toBe('')
  })

  it('keeps the text and shows the error when the action fails', async () => {
    const { body, error, loading, submit } = useCommentForm(
      async () => {
        throw new Error('The oven is broken.')
      },
      { initialBody: 'Original', clearOnSubmit: true },
    )

    await submit()

    expect(error.value).toBe('The oven is broken.')
    expect(body.value).toBe('Original')
    expect(loading.value).toBe(false)
  })
})
