//Recipe photos
//  GET    /recipe/recipes/{recipeUuid}/photos             public, or author if private      getRecipePhotos(recipeUuid)
//  POST   /recipe/recipes/{recipeUuid}/photos             recipe author + CSRF    addRecipePhoto(recipeUuid, photo)
//  PUT    /recipe/recipes/{recipeUuid}/photos/{photoUuid}   recipe author + CSRF    updateRecipePhoto(recipeUuid, photoUuid, photo)
//  DELETE /recipe/recipes/{recipeUuid}/photos/{photoUuid}   recipe author + CSRF    deleteRecipePhoto(recipeUuid, photoUuid)
import { request, type ApiRow } from './client'

export interface RecipePhotoInput {
  //raw Base64, not a data:image/...;base64, URL. 5MB max once decoded
  imageData: string
  //positive, and unique within the recipe (409 otherwise)
  orderId: number
}

export interface ApiRecipePhoto extends ApiRow {
  recipe_uuid: string
  //Base64
  image_data: string
  order_id: number
  created_at: string
}

//in order_id order
export const getRecipePhotos = (recipeUuid: string): Promise<ApiRecipePhoto[]> =>
  request('GET', `/recipes/${recipeUuid}/photos`)

export const addRecipePhoto = (
  recipeUuid: string,
  photo: RecipePhotoInput,
): Promise<ApiRecipePhoto> => request('POST', `/recipes/${recipeUuid}/photos`, photo)

export const updateRecipePhoto = (
  recipeUuid: string,
  photoUuid: string,
  photo: RecipePhotoInput,
): Promise<ApiRecipePhoto> => request('PUT', `/recipes/${recipeUuid}/photos/${photoUuid}`, photo)

export const deleteRecipePhoto = (recipeUuid: string, photoUuid: string): Promise<void> =>
  request('DELETE', `/recipes/${recipeUuid}/photos/${photoUuid}`)
