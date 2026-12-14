//  GET    /api/v1/recipe/{recipeUuid}/reactions             JWT          getReactions(recipeUuid)
//  PUT    /api/v1/recipe/{recipeUuid}/reactions/like        JWT + CSRF   add(recipeUuid, 'like')        again changes nothing
//  DELETE /api/v1/recipe/{recipeUuid}/reactions/like        JWT + CSRF   remove(recipeUuid, 'like')     204
//  PUT    /api/v1/recipe/{recipeUuid}/reactions/favourite   JWT + CSRF   add(recipeUuid, 'favourite')
//  DELETE /api/v1/recipe/{recipeUuid}/reactions/favourite   JWT + CSRF   remove(recipeUuid, 'favourite')
//RecipeReactionController.
//A draft or private recipe can only be reacted to by its author (403).
import { AuthenticatedApiHandler } from '../core/api-handler'
import type { TokenStore } from '../core/token-store'
import type { ReactionKind, RecipeReactionsDto } from '../types/reaction'

export class RecipeReactionApiHandler extends AuthenticatedApiHandler {
  constructor(tokens?: TokenStore) {
    super('/recipe', tokens)
  }

  getReactions(recipeUuid: string): Promise<RecipeReactionsDto> {
    return this.get<RecipeReactionsDto>(`/${recipeUuid}/reactions`)
  }

  //returns the counts after the change
  add(recipeUuid: string, kind: ReactionKind): Promise<RecipeReactionsDto> {
    return this.put<RecipeReactionsDto>(`/${recipeUuid}/reactions/${kind}`)
  }

  remove(recipeUuid: string, kind: ReactionKind): Promise<void> {
    return this.delete(`/${recipeUuid}/reactions/${kind}`)
  }
}
