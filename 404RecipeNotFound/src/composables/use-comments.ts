import { ref } from 'vue'
import { useAuthStore } from '@/stores/auth'
import * as commentService from '@/services/comment-service'
import type { RecipeComment } from '@/services/comment-service'

export const COMMENT_MAX_LENGTH = 500

const toErrorMessage = (e: unknown) =>
  e instanceof Error ? e.message : 'Something went wrong, please try again.'

//returns an error message if the comment is invalid, otherwise an empty string
export const validateComment = (body: string) => {
  if (!body.trim()) return 'Please write a comment first.'
  if (body.trim().length > COMMENT_MAX_LENGTH)
    return `Comments must be ${COMMENT_MAX_LENGTH} characters or fewer.`
  return ''
}

//the comments on one recipe, and the actions to add, edit and delete them
//the actions throw if they fail, so whichever form called them can show the error
export const useComments = (recipeId: string) => {
  const auth = useAuthStore()

  const comments = ref<RecipeComment[]>([])
  const loading = ref(false)
  const error = ref('')

  const requireToken = () => {
    if (!auth.token) throw new Error('You need to be signed in to do that.')
    return auth.token
  }

  const load = async () => {
    error.value = ''
    loading.value = true
    try {
      comments.value = await commentService.getComments(recipeId)
    } catch (e) {
      error.value = toErrorMessage(e)
    } finally {
      loading.value = false
    }
  }

  const addComment = async (body: string) => {
    const comment = await commentService.createComment(requireToken(), recipeId, body)
    comments.value = [comment, ...comments.value]
  }

  const editComment = async (commentId: string, body: string) => {
    const updated = await commentService.updateComment(requireToken(), recipeId, commentId, body)
    comments.value = comments.value.map((c) => (c.id === commentId ? updated : c))
  }

  const removeComment = async (commentId: string) => {
    await commentService.deleteComment(requireToken(), recipeId, commentId)
    comments.value = comments.value.filter((c) => c.id !== commentId)
  }

  //only the author gets the edit and delete buttons, the API still checks this too
  const isOwnComment = (comment: RecipeComment) => comment.authorId === auth.user?.id

  return { comments, loading, error, load, addComment, editComment, removeComment, isOwnComment }
}

//the state behind a single comment box, used for both writing a new comment and editing one
//action is whatever should happen with the text, e.g. addComment or editComment from above
export const useCommentForm = (
  action: (body: string) => Promise<void>,
  { initialBody = '', clearOnSubmit = false } = {},
) => {
  const body = ref(initialBody)
  const error = ref('')
  const loading = ref(false)

  const submit = async () => {
    error.value = validateComment(body.value)
    if (error.value) return

    loading.value = true
    try {
      await action(body.value.trim())
      if (clearOnSubmit) body.value = ''
    } catch (e) {
      error.value = toErrorMessage(e)
    } finally {
      loading.value = false
    }
  }

  return { body, error, loading, submit }
}

//runs an action that can fail (like deleting a comment) and keeps track of its loading and error state
export const useAsyncAction = (action: () => Promise<void>) => {
  const error = ref('')
  const loading = ref(false)

  const run = async () => {
    error.value = ''
    loading.value = true
    try {
      await action()
    } catch (e) {
      error.value = toErrorMessage(e)
    } finally {
      loading.value = false
    }
  }

  return { error, loading, run }
}
