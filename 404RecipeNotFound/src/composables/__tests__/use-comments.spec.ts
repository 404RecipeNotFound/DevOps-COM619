import { describe, it, expect, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { setSession, clearSession } from '@/auth'
import {
  useComments,
  useCommentForm,
  validateComment,
  COMMENT_MAX_LENGTH,
} from '@/composables/use-comments'
import { MOCK_COMMENTS_KEY } from '@/services/comment-service'

//these use the mocked comment service, so comments are kept in localStorage
const chef = { id: 'chef-1', email: 'chef@example.com', name: 'Chef John' }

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
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
    clearSession()
  })

  it('loads an empty list for a recipe with no comments', async () => {
    const { comments, loading, error, load } = useComments('1')
    await load()

    expect(comments.value).toEqual([])
    expect(loading.value).toBe(false)
    expect(error.value).toBe('')
  })

  it('adds a comment as the signed in user, newest first, and keeps it after a reload', async () => {
    setSession('mock-token', chef)
    const { comments, addComment, isOwnComment } = useComments('1')

    await addComment('First!')
    await addComment('Second')

    expect(comments.value.map((c) => c.body)).toEqual(['Second', 'First!'])
    expect(comments.value[0]).toMatchObject({
      recipeId: '1',
      authorId: 'chef-1',
      authorName: 'Chef John',
    })
    expect(isOwnComment(comments.value[0]!)).toBe(true)

    const reloaded = useComments('1')
    await reloaded.load()
    expect(reloaded.comments.value.map((c) => c.body)).toEqual(['Second', 'First!'])
  })

  it('keeps comments separate for each recipe', async () => {
    setSession('mock-token', chef)
    await useComments('1').addComment('On recipe one')

    const other = useComments('2')
    await other.load()
    expect(other.comments.value).toEqual([])
  })

  it('edits a comment and marks it as edited', async () => {
    setSession('mock-token', chef)
    const { comments, addComment, editComment } = useComments('1')
    await addComment('Too much salt')

    await editComment(comments.value[0]!.id, 'Just the right amount of salt')

    expect(comments.value[0]!.body).toBe('Just the right amount of salt')
    expect(comments.value[0]!.updatedAt).toBeTruthy()
  })

  it('deletes a comment', async () => {
    setSession('mock-token', chef)
    const { comments, addComment, removeComment } = useComments('1')
    await addComment('Delete me')

    await removeComment(comments.value[0]!.id)

    expect(comments.value).toEqual([])
    expect(JSON.parse(localStorage.getItem(MOCK_COMMENTS_KEY)!)['1']).toEqual([])
  })

  it('only lets the author edit or delete their comment', async () => {
    setSession('mock-token', chef)
    await useComments('1').addComment('Mine')

    setSession('other-token', { id: 'someone-else', email: 'other@example.com' })
    const { comments, load, editComment, removeComment, isOwnComment } = useComments('1')
    await load()

    expect(isOwnComment(comments.value[0]!)).toBe(false)
    await expect(editComment(comments.value[0]!.id, 'Not mine')).rejects.toThrow(
      'You can only change your own comments.',
    )
    await expect(removeComment(comments.value[0]!.id)).rejects.toThrow(
      'You can only change your own comments.',
    )
    expect(comments.value[0]!.body).toBe('Mine')
  })

  it('needs the user to be signed in to comment', async () => {
    const { addComment } = useComments('1')
    await expect(addComment('Hello')).rejects.toThrow('You need to be signed in to do that.')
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
