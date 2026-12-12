//Recipe comments
//  GET    /recipe/recipes/{recipeUuid}/comments               public, or author if private                       getRecipeComments(recipeUuid)
//  POST   /recipe/recipes/{recipeUuid}/comments               authenticated + CSRF, recipe visible     addRecipeComment(recipeUuid, value)
//  PUT    /recipe/recipes/{recipeUuid}/comments/{commentUuid}   comment author + CSRF                    updateRecipeComment(recipeUuid, commentUuid, value)
//  DELETE /recipe/recipes/{recipeUuid}/comments/{commentUuid}   comment author or recipe author + CSRF   deleteRecipeComment(recipeUuid, commentUuid)
import { request, type ApiRow } from './client'

export interface ApiRecipeComment extends ApiRow {
  recipe_uuid: string
  author_uuid: string
  value: string
  //always false for new comments, callers can't pin their own
  is_pinned: boolean
  created_at: string
  last_modified: string
}

//in creation order
export const getRecipeComments = (recipeUuid: string): Promise<ApiRecipeComment[]> =>
  request('GET', `/recipes/${recipeUuid}/comments`)

//value is up to 10,000 characters, the backend fills in the author
export const addRecipeComment = (recipeUuid: string, value: string): Promise<ApiRecipeComment> =>
  request('POST', `/recipes/${recipeUuid}/comments`, { value })

export const updateRecipeComment = (
  recipeUuid: string,
  commentUuid: string,
  value: string,
): Promise<ApiRecipeComment> =>
  request('PUT', `/recipes/${recipeUuid}/comments/${commentUuid}`, { value })

export const deleteRecipeComment = (recipeUuid: string, commentUuid: string): Promise<void> =>
  request('DELETE', `/recipes/${recipeUuid}/comments/${commentUuid}`)
