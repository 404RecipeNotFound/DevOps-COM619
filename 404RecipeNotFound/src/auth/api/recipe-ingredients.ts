//Recipe ingredients (links between a recipe and the ingredients catalogue in ingredients.ts)
//  GET    /recipe/recipes/{recipeUuid}/ingredients                  public, or author if private      getRecipeIngredients(recipeUuid)
//  POST   /recipe/recipes/{recipeUuid}/ingredients                  recipe author + CSRF    addRecipeIngredient(recipeUuid, ingredientUuid)
//  DELETE /recipe/recipes/{recipeUuid}/ingredients/{ingredientUuid}   recipe author + CSRF    deleteRecipeIngredient(recipeUuid, ingredientUuid)
//There's no PUT - to change an ingredient, delete the link and add the new one.
import { request, type ApiRow } from './client'

//what GET returns: the link's uuid plus the ingredient
export interface ApiRecipeIngredient extends ApiRow {
  ingredient_uuid: string
  name: string
  description: string | null
}

//what POST returns
export interface ApiRecipeIngredientLink extends ApiRow {
  recipe_uuid: string
  ingredient_uuid: string
}

export const getRecipeIngredients = (recipeUuid: string): Promise<ApiRecipeIngredient[]> =>
  request('GET', `/recipes/${recipeUuid}/ingredients`)

//links an existing ingredient, 409 if it's already linked
export const addRecipeIngredient = (
  recipeUuid: string,
  ingredientUuid: string,
): Promise<ApiRecipeIngredientLink> =>
  request('POST', `/recipes/${recipeUuid}/ingredients`, { ingredientUuid })

export const deleteRecipeIngredient = (recipeUuid: string, ingredientUuid: string): Promise<void> =>
  request('DELETE', `/recipes/${recipeUuid}/ingredients/${ingredientUuid}`)
