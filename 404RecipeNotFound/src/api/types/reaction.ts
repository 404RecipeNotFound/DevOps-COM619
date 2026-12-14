//Shapes for RecipeReactionController (/api/v1/recipe/{recipeUuid}/reactions) in COM619-Controller.

//RecipeReactionsDto: a recipe's counts, and what the signed in user has added
export interface RecipeReactionsDto {
  likesCount: number
  favouritesCount: number
  isLiked: boolean
  isFavourited: boolean
}

//the two reactions the backend has, also the last path segment
export type ReactionKind = 'like' | 'favourite'
