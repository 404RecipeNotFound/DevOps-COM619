//Comments on a recipe, for anyone signed in who can see the recipe
//  GET    /recipe/{recipeUuid}/comments                 authenticated                    getRecipeComments(recipeUuid)
//  POST   /recipe/{recipeUuid}/comments                 authenticated                    addRecipeComment(recipeUuid, value)
//  PATCH  /recipe/{recipeUuid}/comments/{commentUuid}   comment author                   updateRecipeComment(recipeUuid, commentUuid, value)
//  DELETE /recipe/{recipeUuid}/comments/{commentUuid}   comment author or recipe author  deleteRecipeComment(recipeUuid, commentUuid)
import { request } from './client'

export interface ApiRecipeComment {
  uuid: string
  recipeUuid: string
  authorUuid: string
  authorDisplayName: string
  parentCommentUuid: string | null
  value: string
  isPinned: boolean
  createdAt: string
  lastModified: string
  //oldest first, replies don't have replies of their own
  replies: ApiRecipeComment[]
}

//pinned first, then newest first, with replies inside the comment they answer
export const getRecipeComments = (recipeUuid: string): Promise<ApiRecipeComment[]> =>
  request('GET', `/recipe/${recipeUuid}/comments`)

export const addRecipeComment = (recipeUuid: string, value: string): Promise<ApiRecipeComment> =>
  request('POST', `/recipe/${recipeUuid}/comments`, { value })

export const updateRecipeComment = (
  recipeUuid: string,
  commentUuid: string,
  value: string,
): Promise<ApiRecipeComment> =>
  request('PATCH', `/recipe/${recipeUuid}/comments/${commentUuid}`, { value })

//also deletes its replies
export const deleteRecipeComment = (recipeUuid: string, commentUuid: string): Promise<void> =>
  request('DELETE', `/recipe/${recipeUuid}/comments/${commentUuid}`)
