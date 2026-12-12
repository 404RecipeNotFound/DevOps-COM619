//Recipe steps
//  GET    /recipe/recipes/{recipeUuid}/steps            public, or author if private      getRecipeSteps(recipeUuid)
//  POST   /recipe/recipes/{recipeUuid}/steps            recipe author + CSRF    addRecipeStep(recipeUuid, step)
//  PUT    /recipe/recipes/{recipeUuid}/steps/{stepUuid}   recipe author + CSRF    updateRecipeStep(recipeUuid, stepUuid, step)
//  DELETE /recipe/recipes/{recipeUuid}/steps/{stepUuid}   recipe author + CSRF    deleteRecipeStep(recipeUuid, stepUuid)
import { request, type ApiRow } from './client'

export interface RecipeStepInput {
  //up to 20,000 characters
  instruction: string
  //positive, and unique within the recipe (409 otherwise)
  orderId: number
}

export interface ApiRecipeStep extends ApiRow {
  recipe_uuid: string
  instruction: string
  order_id: number
}

//in order_id order
export const getRecipeSteps = (recipeUuid: string): Promise<ApiRecipeStep[]> =>
  request('GET', `/recipes/${recipeUuid}/steps`)

export const addRecipeStep = (recipeUuid: string, step: RecipeStepInput): Promise<ApiRecipeStep> =>
  request('POST', `/recipes/${recipeUuid}/steps`, step)

export const updateRecipeStep = (
  recipeUuid: string,
  stepUuid: string,
  step: RecipeStepInput,
): Promise<ApiRecipeStep> => request('PUT', `/recipes/${recipeUuid}/steps/${stepUuid}`, step)

export const deleteRecipeStep = (recipeUuid: string, stepUuid: string): Promise<void> =>
  request('DELETE', `/recipes/${recipeUuid}/steps/${stepUuid}`)
