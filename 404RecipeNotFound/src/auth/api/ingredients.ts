//Ingredients (the shared catalogue, link them to a recipe with recipe-ingredients.ts)
//  GET    /recipe/ingredients                   public                   getIngredients()
//  POST   /recipe/ingredients                   authenticated + CSRF     addIngredient(ingredient)
//  PUT    /recipe/ingredients/{ingredientId}    authenticated + CSRF     updateIngredient(ingredientId, ingredient)
//  DELETE /recipe/ingredients/{ingredientId}    authenticated + CSRF     deleteIngredient(ingredientId)
import { request, type ApiRow } from './client'

export interface IngredientInput {
  //up to 200 characters
  name: string
  //up to 10,000 characters
  description?: string
}

export interface ApiIngredient extends ApiRow {
  name: string
  description: string | null
}

//alphabetical
export const getIngredients = (): Promise<ApiIngredient[]> => request('GET', '/ingredients')

export const addIngredient = (ingredient: IngredientInput): Promise<ApiIngredient> =>
  request('POST', '/ingredients', ingredient)

export const updateIngredient = (
  ingredientId: number,
  ingredient: IngredientInput,
): Promise<ApiIngredient> => request('PUT', `/ingredients/${ingredientId}`, ingredient)

//409 if a recipe still uses it
export const deleteIngredient = (ingredientId: number): Promise<void> =>
  request('DELETE', `/ingredients/${ingredientId}`)
