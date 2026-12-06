//Recipe photos
//  GET    /recipe/recipes/{recipeId}/photos             public, or author if private      getRecipePhotos(recipeId)
//  POST   /recipe/recipes/{recipeId}/photos             recipe author + profile + CSRF    addRecipePhoto(recipeId, photo)
//  PUT    /recipe/recipes/{recipeId}/photos/{photoId}   recipe author + profile + CSRF    updateRecipePhoto(recipeId, photoId, photo)
//  DELETE /recipe/recipes/{recipeId}/photos/{photoId}   recipe author + profile + CSRF    deleteRecipePhoto(recipeId, photoId)
import { request, type ApiRow } from './client'

export interface RecipePhotoInput {
  //raw Base64, not a data:image/...;base64, URL. 5MB max once decoded
  imageData: string
  //positive, and unique within the recipe (409 otherwise)
  orderId: number
}

export interface ApiRecipePhoto extends ApiRow {
  recipe_id: number
  //Base64
  image_data: string
  order_id: number
  created_at: string
}

//in order_id order
export const getRecipePhotos = (recipeId: number): Promise<ApiRecipePhoto[]> =>
  request('GET', `/recipes/${recipeId}/photos`)

export const addRecipePhoto = (
  recipeId: number,
  photo: RecipePhotoInput,
): Promise<ApiRecipePhoto> => request('POST', `/recipes/${recipeId}/photos`, photo)

export const updateRecipePhoto = (
  recipeId: number,
  photoId: number,
  photo: RecipePhotoInput,
): Promise<ApiRecipePhoto> => request('PUT', `/recipes/${recipeId}/photos/${photoId}`, photo)

export const deleteRecipePhoto = (recipeId: number, photoId: number): Promise<void> =>
  request('DELETE', `/recipes/${recipeId}/photos/${photoId}`)
