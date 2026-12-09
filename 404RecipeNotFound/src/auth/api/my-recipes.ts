//The recipes on the My recipes page
//  GET /recipe/me/recipes   authenticated   getMyRecipes(filters)
//The backend doesn't have this endpoint yet, so it's a 404 until it's built.
import { request } from './client'

//leaving one out means it isn't filtered on
export interface MyRecipeFilters {
  isDraft?: boolean
  isPublic?: boolean
  //false is other people's recipes, which are only included if they're favourites
  belongsToYou?: boolean
  favourited?: boolean
}

export interface ApiMyRecipe {
  uuid: string
  title: string
  description: string | null
  isDraft: boolean
  isPublic: boolean
  belongsToYou: boolean
  isFavourited: boolean
  createdAt: string
  updatedAt: string
}

//most recently updated first
export const getMyRecipes = (filters: MyRecipeFilters): Promise<ApiMyRecipe[]> => {
  const query = new URLSearchParams(
    Object.entries(filters).map(([name, value]) => [name, String(value)]),
  )
  return request('GET', `/recipe/me/recipes?${query.toString()}`)
}
