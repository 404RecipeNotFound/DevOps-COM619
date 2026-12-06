//Recipe comments
//  GET    /recipe/recipes/{recipeId}/comments               public, or author if private                       getRecipeComments(recipeId)
//  POST   /recipe/recipes/{recipeId}/comments               authenticated + profile + CSRF, recipe visible     addRecipeComment(recipeId, value)
//  PUT    /recipe/recipes/{recipeId}/comments/{commentId}   comment author + profile + CSRF                    updateRecipeComment(recipeId, commentId, value)
//  DELETE /recipe/recipes/{recipeId}/comments/{commentId}   comment author or recipe author + profile + CSRF   deleteRecipeComment(recipeId, commentId)
import { request, type ApiRow } from './client'

export interface ApiRecipeComment extends ApiRow {
  recipe_id: number
  created_by_profile_id: number
  value: string
  //always false for new comments, callers can't pin their own
  is_pinned: boolean
  created_at: string
  last_modified: string
}

//in creation order
export const getRecipeComments = (recipeId: number): Promise<ApiRecipeComment[]> =>
  request('GET', `/recipes/${recipeId}/comments`)

//value is up to 10,000 characters, the backend fills in the author
export const addRecipeComment = (recipeId: number, value: string): Promise<ApiRecipeComment> =>
  request('POST', `/recipes/${recipeId}/comments`, { value })

export const updateRecipeComment = (
  recipeId: number,
  commentId: number,
  value: string,
): Promise<ApiRecipeComment> =>
  request('PUT', `/recipes/${recipeId}/comments/${commentId}`, { value })

export const deleteRecipeComment = (recipeId: number, commentId: number): Promise<void> =>
  request('DELETE', `/recipes/${recipeId}/comments/${commentId}`)
