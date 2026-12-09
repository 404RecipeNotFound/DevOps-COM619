//Likes and favourites, for anyone signed in who can see the recipe. Someone can have both on the same recipe
//  GET    /recipe/{recipeUuid}/reactions             getRecipeReactions(recipeUuid)
//  PUT    /recipe/{recipeUuid}/reactions/like        addRecipeReaction(recipeUuid, 'like')
//  DELETE /recipe/{recipeUuid}/reactions/like        deleteRecipeReaction(recipeUuid, 'like')
//  PUT    /recipe/{recipeUuid}/reactions/favourite   addRecipeReaction(recipeUuid, 'favourite')
//  DELETE /recipe/{recipeUuid}/reactions/favourite   deleteRecipeReaction(recipeUuid, 'favourite')
import { request } from './client'

export type ReactionType = 'like' | 'favourite'

export interface ApiRecipeReactions {
  likesCount: number
  favouritesCount: number
  //whether the signed in user has added them
  isLiked: boolean
  isFavourited: boolean
}

export const getRecipeReactions = (recipeUuid: string): Promise<ApiRecipeReactions> =>
  request('GET', `/recipe/${recipeUuid}/reactions`)

//adding one that's already there, or removing one that isn't, changes nothing
export const addRecipeReaction = (
  recipeUuid: string,
  type: ReactionType,
): Promise<ApiRecipeReactions> => request('PUT', `/recipe/${recipeUuid}/reactions/${type}`)

export const deleteRecipeReaction = (recipeUuid: string, type: ReactionType): Promise<void> =>
  request('DELETE', `/recipe/${recipeUuid}/reactions/${type}`)
