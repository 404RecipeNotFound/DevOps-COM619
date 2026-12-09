//Recipes, including their steps and ingredients
//  GET    /guest/tiles     published, public recipes, newest first   getRecipeTiles()
//  POST   /recipe          authenticated                             createRecipeDraft(draft)
//  GET    /recipe/{uuid}   authenticated, author only if private     getRecipe(recipeUuid)
//  PUT    /recipe/{uuid}   recipe author                             updateRecipe(recipeUuid, recipe)
import { request } from './client'
import type { ApiRecipePhoto } from './recipe-photos'

export interface ApiRecipeTile {
  uuid: string
  title: string
  description: string | null
  authorUuid: string
  //the recipe's first photo, Base64
  photo: string | null
  likesCount: number
  favouritesCount: number
}

export interface ApiRecipeStep {
  uuid: string
  instruction: string
  orderId: number
}

export interface ApiRecipeIngredient {
  uuid: string
  ingredientUuid: string
  ingredientName: string
  measurement: string
  description: string | null
}

export interface ApiRecipe {
  uuid: string
  authorUuid: string
  title: string
  description: string | null
  //minutes
  timeToCook: number | null
  preparationTime: number | null
  yield: number | null
  isPublic: boolean
  isDraft: boolean
  createdAt: string
  ingredients: ApiRecipeIngredient[]
  photos: ApiRecipePhoto[]
  steps: ApiRecipeStep[]
}

//replaces the whole recipe apart from its photos. Published recipes need a yield, both times, a step and an ingredient
export interface RecipeInput {
  title: string
  description: string | null
  //0 to 1440 minutes
  timeToCook: number | null
  preparationTime: number | null
  //at least 1
  yield: number | null
  isPublic: boolean
  isDraft: boolean
  steps: { instruction: string; orderId: number }[]
  //each ingredient can only be used once, measurement is up to 100 characters
  ingredients: { ingredientUuid: string; measurement: string }[]
}

//the backend sends them a page at a time, this is the newest 100
export const getRecipeTiles = async (): Promise<ApiRecipeTile[]> =>
  (await request<{ content: ApiRecipeTile[] }>('GET', '/guest/tiles?page=0&size=100')).content

//new recipes always start as a private draft, updateRecipe fills in the rest
export const createRecipeDraft = (draft: { title: string }): Promise<ApiRecipe> =>
  request('POST', '/recipe', draft)

export const getRecipe = (recipeUuid: string): Promise<ApiRecipe> =>
  request('GET', `/recipe/${recipeUuid}`)

export const updateRecipe = (recipeUuid: string, recipe: RecipeInput): Promise<ApiRecipe> =>
  request('PUT', `/recipe/${recipeUuid}`, recipe)
