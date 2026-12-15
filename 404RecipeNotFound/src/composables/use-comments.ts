import { ref, computed, toValue, type MaybeRefOrGetter } from 'vue'
import { useAuthStore } from '@/stores/auth'
import * as commentService from '@/services/comment-service'
import { MAX_PINNED_COMMENTS, type RecipeComment } from '@/services/comment-service'

export const COMMENT_MAX_LENGTH = 500
//how many comments are shown to start with, and how many more each time the reader gets to the end
export const COMMENTS_PER_PAGE = 50

const toErrorMessage = (e: unknown) =>
  e instanceof Error ? e.message : 'Something went wrong, please try again.'

//returns an error message if the comment is invalid, otherwise an empty string
export const validateComment = (body: string) => {
  if (!body.trim()) return 'Please write a comment first.'
  if (body.trim().length > COMMENT_MAX_LENGTH)
    return `Comments must be ${COMMENT_MAX_LENGTH} characters or fewer.`
  return ''
}

//the comments on one recipe (top-level ones, each holding its replies), and the actions on them.
//the actions throw if they fail, so whichever form or button called them can show the error.
//recipeOwnerId is who wrote the recipe: they can pin comments and delete anyone's
export const useComments = (recipeId: string, recipeOwnerId: MaybeRefOrGetter<string> = '') => {
  const auth = useAuthStore()

  const comments = ref<RecipeComment[]>([])
  const loading = ref(false)
  const error = ref('')

  //replies included
  const total = computed(() =>
    comments.value.reduce((sum, comment) => sum + 1 + comment.replies.length, 0),
  )
  const pinnedCount = computed(() => comments.value.filter((c) => c.isPinned).length)

  //the API sends every comment at once, so this only limits how many top-level comments are on the page.
  //if it ever gets paging, showMore is where the next page should be fetched
  const visibleCount = ref(COMMENTS_PER_PAGE)
  const visibleComments = computed(() => comments.value.slice(0, visibleCount.value))
  const hasMore = computed(() => visibleCount.value < comments.value.length)
  const showMore = () => {
    if (hasMore.value) visibleCount.value += COMMENTS_PER_PAGE
  }

  //the JWT is what actually signs the request, this just saves a pointless round trip
  const requireUser = () => {
    if (!auth.user) throw new Error('You need to be signed in to do that.')
    return auth.user
  }

  const load = async () => {
    error.value = ''
    loading.value = true
    try {
      comments.value = await commentService.getComments(recipeId, auth.user)
    } catch (e) {
      error.value = toErrorMessage(e)
    } finally {
      loading.value = false
    }
  }

  //swaps in what the API sent back for a changed comment, wherever it is, keeping the picture already loaded
  //and its replies (the API leaves a reply's avatar out, and sends replies without them)
  const replace = (updated: RecipeComment) => {
    const merge = (old: RecipeComment): RecipeComment => ({
      ...updated,
      authorAvatarUrl: old.authorAvatarUrl ?? updated.authorAvatarUrl,
      replies: old.replies,
    })
    comments.value = commentService.sortComments(
      comments.value.map((c) =>
        c.id === updated.id
          ? merge(c)
          : { ...c, replies: c.replies.map((r) => (r.id === updated.id ? merge(r) : r)) },
      ),
    )
  }

  const addComment = async (body: string) => {
    const comment = await commentService.createComment(recipeId, body, requireUser())
    //new comments go first, after any pinned ones
    comments.value = commentService.sortComments([comment, ...comments.value])
    //make room for it, rather than pushing the last one shown off the end
    visibleCount.value++
  }

  const addReply = async (parentId: string, body: string) => {
    const reply = await commentService.createComment(recipeId, body, requireUser(), parentId)
    comments.value = comments.value.map((c) =>
      c.id === parentId ? { ...c, replies: [...c.replies, reply] } : c,
    )
  }

  const editComment = async (commentId: string, body: string) => {
    replace(await commentService.updateComment(recipeId, commentId, body, requireUser()))
  }

  const togglePin = async (comment: RecipeComment) => {
    if (!comment.isPinned && pinnedCount.value >= MAX_PINNED_COMMENTS) {
      throw new Error(`You can pin up to ${MAX_PINNED_COMMENTS} comments.`)
    }
    replace(await commentService.setPinned(recipeId, comment.id, !comment.isPinned, requireUser()))
  }

  //deleting a comment takes its replies with it, on the backend too
  const removeComment = async (commentId: string) => {
    requireUser()
    await commentService.deleteComment(recipeId, commentId)
    comments.value = comments.value
      .filter((c) => c.id !== commentId)
      .map((c) => ({ ...c, replies: c.replies.filter((r) => r.id !== commentId) }))
  }

  //these only decide which buttons show, the API checks them all again.
  //the recipe's author moderates its comments: they can pin, delete and report them.
  //only a comment's own author can edit it, they can delete it too but can't pin it
  const isOwnComment = (comment: RecipeComment) => !!auth.user && comment.authorId === auth.user.id
  const isRecipeOwner = computed(() => !!auth.user && toValue(recipeOwnerId) === auth.user.id)
  const canEdit = isOwnComment
  const canDelete = (comment: RecipeComment) => isOwnComment(comment) || isRecipeOwner.value
  //anyone, the recipe's author included, can report someone else's comment. there's no reporting your own
  const canReport = (comment: RecipeComment) => !isOwnComment(comment)
  //only top-level comments can be pinned or replied to
  const canPin = (comment: RecipeComment) => isRecipeOwner.value && !comment.parentId
  const canReply = (comment: RecipeComment) => !!auth.user && !comment.parentId

  return {
    comments,
    visibleComments,
    total,
    pinnedCount,
    hasMore,
    showMore,
    loading,
    error,
    load,
    addComment,
    addReply,
    editComment,
    togglePin,
    removeComment,
    isOwnComment,
    canEdit,
    canDelete,
    canReport,
    canPin,
    canReply,
  }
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
