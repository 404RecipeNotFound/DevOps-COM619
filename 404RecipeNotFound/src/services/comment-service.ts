//Comments on a recipe, through /recipe/recipes/{recipeId}/comments (see src/auth/api/recipe-comments.ts).
//The backend works out the author from the auth cookie, and only lets them edit their own comments.
//Comments only come back with the author's profile id, and there's no endpoint to look up someone else's
//profile yet, so other people's comments show a stand-in name.
import * as api from '@/auth/api'
import { ApiError } from '@/auth/api'
import type { AuthUser } from '@/auth'

export interface RecipeComment {
  id: string
  recipeId: string
  //the author's profile id
  authorId: string
  authorName: string
  authorAvatarUrl?: string
  body: string
  //ISO date strings, updatedAt is only set once the comment has been edited
  createdAt: string
  updatedAt?: string
}

export const OTHER_AUTHOR_NAME = 'Fellow cook'

const errorMessage = (e: unknown): string => {
  if (e instanceof ApiError) {
    if (e.status === 401) return 'You need to be signed in to do that.'
    if (e.status === 403) return 'You can only change your own comments.'
    if (e.status === 404) return 'That comment or recipe no longer exists.'
    if (e.status === 409) return 'Please set up your profile before commenting.'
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

const toApiId = (id: string) => {
  const number = Number(id)
  if (!Number.isInteger(number) || number < 1) throw new ApiError(404, 'Not found')
  return number
}

//viewer is whoever is signed in, so their own comments can show their name and picture
const fromApi = (comment: api.ApiRecipeComment, viewer: AuthUser | null): RecipeComment => {
  const authorId = String(comment.created_by_profile_id)
  const own = viewer?.profileId != null && String(viewer.profileId) === authorId ? viewer : null
  return {
    id: String(comment.id),
    recipeId: String(comment.recipe_id),
    authorId,
    authorName: own ? own.name || own.username : OTHER_AUTHOR_NAME,
    authorAvatarUrl: own?.avatarUrl,
    body: comment.value,
    createdAt: comment.created_at,
    ...(comment.last_modified &&
      comment.last_modified !== comment.created_at && { updatedAt: comment.last_modified }),
  }
}

//newest first, the API sends them oldest first
export const getComments = (recipeId: string, viewer: AuthUser | null) =>
  friendly(async () =>
    (await api.getRecipeComments(toApiId(recipeId)))
      .map((comment) => fromApi(comment, viewer))
      .reverse(),
  )

export const createComment = (recipeId: string, body: string, viewer: AuthUser | null) =>
  friendly(async () => fromApi(await api.addRecipeComment(toApiId(recipeId), body), viewer))

export const updateComment = (
  recipeId: string,
  commentId: string,
  body: string,
  viewer: AuthUser | null,
) =>
  friendly(async () =>
    fromApi(await api.updateRecipeComment(toApiId(recipeId), toApiId(commentId), body), viewer),
  )

export const deleteComment = (recipeId: string, commentId: string) =>
  friendly(() => api.deleteRecipeComment(toApiId(recipeId), toApiId(commentId)))
