//Comments on a recipe, through /recipe/{recipeUuid}/comments (see src/auth/api/recipe-comments.ts).
//The backend works out the author from the token, and only lets them edit their own comments.
import * as api from '@/auth/api'
import { ApiError } from '@/auth/api'
import type { AuthUser } from '@/auth'

export interface RecipeComment {
  id: string
  recipeId: string
  //the author's user id
  authorId: string
  authorName: string
  authorAvatarUrl?: string
  //the comment this one replies to, if it's a reply
  parentId?: string
  body: string
  //ISO date strings, updatedAt is only set once the comment has been edited
  createdAt: string
  updatedAt?: string
}

const errorMessage = (e: unknown): string => {
  if (e instanceof ApiError) {
    if (e.status === 401) return 'You need to be signed in to do that.'
    if (e.status === 403) return 'You can only change your own comments.'
    if (e.status === 404) return 'That comment or recipe no longer exists.'
    if (e.status === 400) return 'That comment was not accepted, please check it and try again.'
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

//viewer is whoever is signed in, as the backend only sends other people's names and not their pictures
const fromApi = (comment: api.ApiRecipeComment, viewer: AuthUser | null): RecipeComment => ({
  id: comment.uuid,
  recipeId: comment.recipeUuid,
  authorId: comment.authorUuid,
  authorName: comment.authorDisplayName,
  authorAvatarUrl: viewer?.id === comment.authorUuid ? viewer.avatarUrl : undefined,
  ...(comment.parentCommentUuid && { parentId: comment.parentCommentUuid }),
  body: comment.value,
  createdAt: comment.createdAt,
  ...(comment.lastModified !== comment.createdAt && { updatedAt: comment.lastModified }),
})

//newest first, with any replies straight after the comment they answer
export const getComments = (recipeId: string, viewer: AuthUser | null) =>
  friendly(async () =>
    (await api.getRecipeComments(recipeId))
      .flatMap((comment) => [comment, ...comment.replies])
      .map((comment) => fromApi(comment, viewer)),
  )

export const createComment = (recipeId: string, body: string, viewer: AuthUser | null) =>
  friendly(async () => fromApi(await api.addRecipeComment(recipeId, body), viewer))

export const updateComment = (
  recipeId: string,
  commentId: string,
  body: string,
  viewer: AuthUser | null,
) => friendly(async () => fromApi(await api.updateRecipeComment(recipeId, commentId, body), viewer))

export const deleteComment = (recipeId: string, commentId: string) =>
  friendly(() => api.deleteRecipeComment(recipeId, commentId))
