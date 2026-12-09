import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { clearSession } from '@/auth'
import {
  useComments,
  useCommentForm,
  validateComment,
  COMMENT_MAX_LENGTH,
} from '@/composables/use-comments'
import { signInAs, useFakeBackend } from '@/testing/use-fake-backend'
import type { FakeAccount, FakeBackend, FakeRecipe } from '@/testing/fake-backend'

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
  let chef: FakeAccount
  let author: FakeAccount
  let toast: FakeRecipe

  beforeEach(async () => {
    setActivePinia(createPinia())
    backend = useFakeBackend()
    author = backend.addAccount('author')
    chef = backend.addAccount('chef', { firstName: 'Chef', surname: 'John' })
    toast = backend.addRecipe(author, { title: 'Toast' })
    await signInAs(backend, chef)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('loads an empty list for a recipe with no comments', async () => {
    const { comments, loading, error, load } = useComments(toast.uuid)
    await load()

    expect(comments.value).toEqual([])
    expect(loading.value).toBe(false)
    expect(error.value).toBe('')
  })

  it('adds a comment as the signed in user, newest first, and keeps it after a reload', async () => {
    const { comments, addComment, isOwnComment } = useComments(toast.uuid)

    await addComment('First!')
    await addComment('Second')

    expect(comments.value.map((c) => c.body)).toEqual(['Second', 'First!'])
    expect(comments.value[0]).toMatchObject({ recipeId: toast.uuid, authorName: 'Chef John' })
    expect(isOwnComment(comments.value[0]!)).toBe(true)

    const reloaded = useComments(toast.uuid)
    await reloaded.load()
    expect(reloaded.comments.value.map((c) => c.body)).toEqual(['Second', 'First!'])
  })

  it('keeps comments separate for each recipe', async () => {
    const jam = backend.addRecipe(author, { title: 'Jam' })
    await useComments(toast.uuid).addComment('On toast')

    const other = useComments(jam.uuid)
    await other.load()
    expect(other.comments.value).toEqual([])
  })

  it('edits a comment and marks it as edited', async () => {
    const { comments, addComment, editComment } = useComments(toast.uuid)
    await addComment('Too much salt')
    expect(comments.value[0]!.updatedAt).toBeUndefined()

    await editComment(comments.value[0]!.id, 'Just the right amount of salt')

    expect(comments.value[0]!.body).toBe('Just the right amount of salt')
    expect(comments.value[0]!.updatedAt).toBeTruthy()
  })

  it('shows replies after the comment they answer, and deletes them with it', async () => {
    const question = backend.addComment(toast, chef, 'Can I freeze this?')
    backend.addComment(toast, author, 'Yes!', question)
    backend.addComment(toast, author, 'Enjoy')
    const { comments, load, removeComment } = useComments(toast.uuid)
    await load()

    expect(comments.value.map((c) => c.body)).toEqual(['Enjoy', 'Can I freeze this?', 'Yes!'])
    expect(comments.value[2]!.parentId).toBe(question.uuid)

    await removeComment(question.uuid)

    expect(comments.value.map((c) => c.body)).toEqual(['Enjoy'])
    expect(backend.comments.map((c) => c.value)).toEqual(['Enjoy'])
  })

  it("shows other people's names, and only lets the author edit their comment", async () => {
    await useComments(toast.uuid).addComment('Mine')

    await signInAs(backend, author)
    const { comments, load, editComment, isOwnComment } = useComments(toast.uuid)
    await load()

    expect(comments.value[0]!.authorName).toBe('Chef John')
    expect(isOwnComment(comments.value[0]!)).toBe(false)
    await expect(editComment(comments.value[0]!.id, 'Not mine')).rejects.toThrow(
      'You can only change your own comments.',
    )
    expect(comments.value[0]!.body).toBe('Mine')
  })

  it('needs the user to be signed in to comment', async () => {
    clearSession()
    const { addComment } = useComments(toast.uuid)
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
