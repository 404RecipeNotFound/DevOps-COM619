//Comments on a recipe, through RecipeCommentController (/api/v1/recipe/{recipeUuid}/comments, see
//src/api/handlers/recipe-comment-api-handler.ts). Reading them needs an account too.
//Comments come back as top-level comments with their replies inside (one level deep), each with the author's
//display name. Authors' pictures come from GET /api/v1/user/{uuid}/profile-picture.
import {
  ApiError,
  commentApi,
  userApi,
  type RecipeCommentDto,
  type UpdateRecipeCommentRequest,
} from '@/api'
import type { AuthUser } from '@/auth'
import { blobToDataUrl } from '@/utils/base64-image'

export interface RecipeComment {
  id: string
  recipeId: string
  //the author's uuid
  authorId: string
  authorName: string
  authorAvatarUrl?: string
  body: string
  //ISO date strings, updatedAt is only set once the comment has been changed
  createdAt: string
  updatedAt?: string
  //the comment this replies to, null for a top-level comment
  parentId: string | null
  isPinned: boolean
  //oldest first. Always empty on a reply, as replies can't be replied to
  replies: RecipeComment[]
}

//the backend allows this many pinned comments on a recipe at once (RecipeCommentPolicy)
export const MAX_PINNED_COMMENTS = 3

const errorMessage = (e: unknown): string => {
  if (e instanceof ApiError) {
    if (e.status === 401) return 'You need to be signed in to do that.'
    if (e.status === 403) return 'You can only change your own comments.'
    if (e.status === 404) return 'That comment or recipe no longer exists.'
    //the backend's reason says exactly what was wrong, e.g. "Only top-level comments can be replied to"
    if (e.status === 400 || e.status === 409) return e.message
    if (e.isNetworkError) return e.message
  }
  return 'Something went wrong, please try again.'
}

const friendly = async <T>(action: () => Promise<T>): Promise<T> => {
  try {
    return await action()
  } catch (e) {
    throw new Error(errorMessage(e))
  }
}

//records are only ever addressed by uuid, anything else can't exist
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const toApiId = (id: string) => {
  if (!UUID_PATTERN.test(id)) throw new ApiError(404, 'Not found')
  return id
}

//how many comments there are, replies included
export const countComments = (comments: RecipeCommentDto[]): number =>
  comments.reduce((total, comment) => total + 1 + comment.replies.length, 0)

//pinned comments first, then newest first. Replies read as a conversation, oldest first
const byPinnedThenNewest = (a: RecipeComment, b: RecipeComment) =>
  Number(b.isPinned) - Number(a.isPinned) || b.createdAt.localeCompare(a.createdAt)
const byOldest = (a: RecipeComment, b: RecipeComment) => a.createdAt.localeCompare(b.createdAt)

//viewer is whoever is signed in: their own picture is already loaded, so it isn't fetched again
const fromApi = (comment: RecipeCommentDto, viewer: AuthUser | null): RecipeComment => ({
  id: comment.uuid,
  recipeId: comment.recipeUuid,
  authorId: comment.authorUuid,
  authorName: comment.authorDisplayName,
  ...(viewer?.id === comment.authorUuid &&
    viewer.avatarUrl && { authorAvatarUrl: viewer.avatarUrl }),
  body: comment.value,
  createdAt: comment.createdAt,
  ...(comment.lastModified &&
    comment.lastModified !== comment.createdAt && { updatedAt: comment.lastModified }),
  parentId: comment.parentCommentUuid,
  isPinned: comment.isPinned,
  replies: comment.replies.map((reply) => fromApi(reply, viewer)).sort(byOldest),
})

//authors' pictures, kept for the session so each one is only fetched once. undefined means none
const avatars = new Map<string, Promise<string | undefined>>()

const avatarOf = (userUuid: string) => {
  let avatar = avatars.get(userUuid)
  if (!avatar) {
    avatar = userApi
      .getProfilePicture(userUuid)
      .then((blob) => (blob ? blobToDataUrl(blob) : undefined))
      //a missing or failed picture just means the initials
      .catch(() => undefined)
    avatars.set(userUuid, avatar)
  }
  return avatar
}

//forgets the cached pictures, e.g. for tests
export const clearAvatarCache = () => avatars.clear()

const withAvatars = async (comments: RecipeComment[]): Promise<RecipeComment[]> => {
  const all = comments.flatMap((comment) => [comment, ...comment.replies])
  const authors = [...new Set(all.filter((c) => !c.authorAvatarUrl).map((c) => c.authorId))]
  const found = new Map(
    await Promise.all(authors.map(async (uuid) => [uuid, await avatarOf(uuid)] as const)),
  )
  const fill = (comment: RecipeComment): RecipeComment => ({
    ...comment,
    authorAvatarUrl: comment.authorAvatarUrl ?? found.get(comment.authorId),
    replies: comment.replies.map(fill),
  })
  return comments.map(fill)
}

//the order they're shown in: pinned first, then newest first
export const sortComments = (comments: RecipeComment[]) => [...comments].sort(byPinnedThenNewest)

export const getComments = (recipeId: string, viewer: AuthUser | null) =>
  friendly(async () => {
    const comments = (await commentApi.getComments(toApiId(recipeId))).map((comment) =>
      fromApi(comment, viewer),
    )
    return sortComments(await withAvatars(comments))
  })

//parentId makes it a reply to that top-level comment
export const createComment = (
  recipeId: string,
  body: string,
  viewer: AuthUser | null,
  parentId: string | null = null,
) =>
  friendly(async () =>
    fromApi(
      await commentApi.addComment(toApiId(recipeId), {
        value: body,
        ...(parentId && { parentCommentUuid: toApiId(parentId) }),
      }),
      viewer,
    ),
  )

const patch = (
  recipeId: string,
  commentId: string,
  changes: UpdateRecipeCommentRequest,
  viewer: AuthUser | null,
) =>
  friendly(async () =>
    fromApi(await commentApi.updateComment(toApiId(recipeId), toApiId(commentId), changes), viewer),
  )

//only the comment's author can change its text
export const updateComment = (
  recipeId: string,
  commentId: string,
  body: string,
  viewer: AuthUser | null,
) => patch(recipeId, commentId, { value: body }, viewer)

//only the recipe's author can pin, and only top-level comments
export const setPinned = (
  recipeId: string,
  commentId: string,
  isPinned: boolean,
  viewer: AuthUser | null,
) => patch(recipeId, commentId, { isPinned }, viewer)

//the comment's author or the recipe's author. Deleting a comment deletes its replies too
export const deleteComment = (recipeId: string, commentId: string) =>
  friendly(() => commentApi.deleteComment(toApiId(recipeId), toApiId(commentId)))
