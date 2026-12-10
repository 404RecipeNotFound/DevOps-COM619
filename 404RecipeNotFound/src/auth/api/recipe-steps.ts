//Recipe steps
//  GET    /recipe/recipes/{recipeId}/steps            public, or author if private      getRecipeSteps(recipeId)
//  POST   /recipe/recipes/{recipeId}/steps            recipe author + profile + CSRF    addRecipeStep(recipeId, step)
//  PUT    /recipe/recipes/{recipeId}/steps/{stepId}   recipe author + profile + CSRF    updateRecipeStep(recipeId, stepId, step)
//  DELETE /recipe/recipes/{recipeId}/steps/{stepId}   recipe author + profile + CSRF    deleteRecipeStep(recipeId, stepId)
import { request, type ApiRow } from './client'

export interface RecipeStepInput {
  //up to 20,000 characters
  instruction: string
  //positive, and unique within the recipe (409 otherwise)
  orderId: number
}

export interface ApiRecipeStep extends ApiRow {
  recipe_id: number
  instruction: string
  order_id: number
}

//in order_id order
export const getRecipeSteps = (recipeId: number): Promise<ApiRecipeStep[]> =>
  request('GET', `/recipes/${recipeId}/steps`)

export const addRecipeStep = (recipeId: number, step: RecipeStepInput): Promise<ApiRecipeStep> =>
  request('POST', `/recipes/${recipeId}/steps`, step)

export const updateRecipeStep = (
  recipeId: number,
  stepId: number,
  step: RecipeStepInput,
): Promise<ApiRecipeStep> => request('PUT', `/recipes/${recipeId}/steps/${stepId}`, step)

export const deleteRecipeStep = (recipeId: number, stepId: number): Promise<void> =>
  request('DELETE', `/recipes/${recipeId}/steps/${stepId}`)
