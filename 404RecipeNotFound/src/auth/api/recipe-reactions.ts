//Reactions on a recipe (one per profile per recipe)
//  GET    /recipe/recipes/{recipeId}/reactions   public, or author if private                     getRecipeReactions(recipeId)
//  POST   /recipe/recipes/{recipeId}/reactions   authenticated + profile + CSRF, recipe visible   addRecipeReaction(recipeId, reactionId)
//  PUT    /recipe/recipes/{recipeId}/reactions   authenticated + profile + CSRF, recipe visible   updateRecipeReaction(recipeId, reactionId)
//  DELETE /recipe/recipes/{recipeId}/reactions   authenticated + profile + CSRF, recipe visible   deleteRecipeReaction(recipeId)
import { request, type ApiRow } from './client'

export interface ApiRecipeReaction extends ApiRow {
  recipe_id: number
  profile_id: number
  reaction_id: number
  name: string
  weighting: number
}

//what POST and PUT return
export interface ApiRecipeReactionLink extends ApiRow {
  recipe_id: number
  profile_id: number
  reaction_id: number
}

export const getRecipeReactions = (recipeId: number): Promise<ApiRecipeReaction[]> =>
  request('GET', `/recipes/${recipeId}/reactions`)

//a second POST from the same profile gets 409, use updateRecipeReaction to change it
export const addRecipeReaction = (
  recipeId: number,
  reactionId: number,
): Promise<ApiRecipeReactionLink> =>
  request('POST', `/recipes/${recipeId}/reactions`, { reactionId })

export const updateRecipeReaction = (
  recipeId: number,
  reactionId: number,
): Promise<ApiRecipeReactionLink> =>
  request('PUT', `/recipes/${recipeId}/reactions`, { reactionId })

//removes the signed in user's reaction
export const deleteRecipeReaction = (recipeId: number): Promise<void> =>
  request('DELETE', `/recipes/${recipeId}/reactions`)
