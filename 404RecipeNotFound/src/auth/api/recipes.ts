//Recipes
//  GET    /recipe/recipes               public (+ your own private ones)    getRecipes()
//  GET    /recipe/recipes/{recipeId}    public, or author if private       getRecipe(recipeId)
//  POST   /recipe/recipes               authenticated + profile + CSRF     addRecipe(recipe)
//  PUT    /recipe/recipes/{recipeId}    recipe author + profile + CSRF     updateRecipe(recipeId, recipe)
//  DELETE /recipe/recipes/{recipeId}    recipe author + profile + CSRF     deleteRecipe(recipeId)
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
  created_by_profile_id: number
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
export const getRecipe = (recipeId: number): Promise<ApiRecipe> =>
  request('GET', `/recipes/${recipeId}`)

//409 until the user has created a profile
export const addRecipe = (recipe: RecipeInput): Promise<ApiRecipe> =>
  request('POST', '/recipes', recipe)

//optional fields left out are cleared, and isPublic goes back to true
export const updateRecipe = (recipeId: number, recipe: RecipeInput): Promise<ApiRecipe> =>
  request('PUT', `/recipes/${recipeId}`, recipe)

//also deletes its steps, photos, comments, reactions and ingredient links
export const deleteRecipe = (recipeId: number): Promise<void> =>
  request('DELETE', `/recipes/${recipeId}`)
