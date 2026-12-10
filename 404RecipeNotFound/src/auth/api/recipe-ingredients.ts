//Recipe ingredients (links between a recipe and the ingredients catalogue in ingredients.ts)
//  GET    /recipe/recipes/{recipeId}/ingredients                  public, or author if private      getRecipeIngredients(recipeId)
//  POST   /recipe/recipes/{recipeId}/ingredients                  recipe author + profile + CSRF    addRecipeIngredient(recipeId, ingredientId)
//  DELETE /recipe/recipes/{recipeId}/ingredients/{ingredientId}   recipe author + profile + CSRF    deleteRecipeIngredient(recipeId, ingredientId)
//There's no PUT - to change an ingredient, delete the link and add the new one.
import { request, type ApiRow } from './client'

//what GET returns: the link's id/uuid plus the ingredient
export interface ApiRecipeIngredient extends ApiRow {
  ingredient_id: number
  ingredient_uuid: string
  name: string
  description: string | null
}

//what POST returns
export interface ApiRecipeIngredientLink extends ApiRow {
  recipe_id: number
  ingredient_id: number
}

export const getRecipeIngredients = (recipeId: number): Promise<ApiRecipeIngredient[]> =>
  request('GET', `/recipes/${recipeId}/ingredients`)

//links an existing ingredient, 409 if it's already linked
export const addRecipeIngredient = (
  recipeId: number,
  ingredientId: number,
): Promise<ApiRecipeIngredientLink> =>
  request('POST', `/recipes/${recipeId}/ingredients`, { ingredientId })

export const deleteRecipeIngredient = (recipeId: number, ingredientId: number): Promise<void> =>
  request('DELETE', `/recipes/${recipeId}/ingredients/${ingredientId}`)
