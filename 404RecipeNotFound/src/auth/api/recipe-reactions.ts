//Reactions on a recipe (one per user per recipe)
//  GET    /recipe/recipes/{recipeUuid}/reactions   public, or author if private                     getRecipeReactions(recipeUuid)
//  POST   /recipe/recipes/{recipeUuid}/reactions   authenticated + CSRF, recipe visible   addRecipeReaction(recipeUuid, reactionUuid)
//  PUT    /recipe/recipes/{recipeUuid}/reactions   authenticated + CSRF, recipe visible   updateRecipeReaction(recipeUuid, reactionUuid)
//  DELETE /recipe/recipes/{recipeUuid}/reactions   authenticated + CSRF, recipe visible   deleteRecipeReaction(recipeUuid)
import { request, type ApiRow } from './client'

export interface ApiRecipeReaction extends ApiRow {
  recipe_uuid: string
  user_uuid: string
  reaction_uuid: string
  name: string
  weighting: number
}

//what POST and PUT return
export interface ApiRecipeReactionLink extends ApiRow {
  recipe_uuid: string
  user_uuid: string
  reaction_uuid: string
}

export const getRecipeReactions = (recipeUuid: string): Promise<ApiRecipeReaction[]> =>
  request('GET', `/recipes/${recipeUuid}/reactions`)

//a second POST from the same user gets 409, use updateRecipeReaction to change it
export const addRecipeReaction = (
  recipeUuid: string,
  reactionUuid: string,
): Promise<ApiRecipeReactionLink> =>
  request('POST', `/recipes/${recipeUuid}/reactions`, { reactionUuid })

export const updateRecipeReaction = (
  recipeUuid: string,
  reactionUuid: string,
): Promise<ApiRecipeReactionLink> =>
  request('PUT', `/recipes/${recipeUuid}/reactions`, { reactionUuid })

//removes the signed in user's reaction
export const deleteRecipeReaction = (recipeUuid: string): Promise<void> =>
  request('DELETE', `/recipes/${recipeUuid}/reactions`)
