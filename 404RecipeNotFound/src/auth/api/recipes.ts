//Recipes
//  GET    /recipe/recipes               public (+ your own private ones)    getRecipes()
//  GET    /recipe/recipes/{recipeUuid}    public, or author if private       getRecipe(recipeUuid)
//  POST   /recipe/recipes               authenticated + CSRF     addRecipe(recipe)
//  PUT    /recipe/recipes/{recipeUuid}    recipe author + CSRF     updateRecipe(recipeUuid, recipe)
//  DELETE /recipe/recipes/{recipeUuid}    recipe author + CSRF     deleteRecipe(recipeUuid)
import { request, type ApiRow } from './client'

//the backend sets the owner from the signed in account, so never send one
export interface RecipeInput {
  //up to 500 characters
  title: string
  //up to 50,000 characters
  description?: string
  timeToCook?: number
  preparationTime?: number
  //defaults to true when left out
  isPublic?: boolean
}

export interface ApiRecipe extends ApiRow {
  author_uuid: string
  title: string
  description: string | null
  time_to_cook: number | null
  preparation_time: number | null
  is_public: boolean
  created_at: string
}

//public recipes, plus the signed in user's own private ones
export const getRecipes = (): Promise<ApiRecipe[]> => request('GET', '/recipes')

//404 for a private recipe unless you're its author
export const getRecipe = (recipeUuid: string): Promise<ApiRecipe> =>
  request('GET', `/recipes/${recipeUuid}`)

export const addRecipe = (recipe: RecipeInput): Promise<ApiRecipe> =>
  request('POST', '/recipes', recipe)

//optional fields left out are cleared, and isPublic goes back to true
export const updateRecipe = (recipeUuid: string, recipe: RecipeInput): Promise<ApiRecipe> =>
  request('PUT', `/recipes/${recipeUuid}`, recipe)

//also deletes its steps, photos, comments, reactions and ingredient links
export const deleteRecipe = (recipeUuid: string): Promise<void> =>
  request('DELETE', `/recipes/${recipeUuid}`)
