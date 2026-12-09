//Photos on a recipe, which come back with the recipe itself
//  POST   /recipe/{recipeUuid}/photos               recipe author   addRecipePhoto(recipeUuid, photo)
//  DELETE /recipe/{recipeUuid}/photos/{photoUuid}   recipe author   deleteRecipePhoto(recipeUuid, photoUuid)
import { request } from './client'

export interface ApiRecipePhoto {
  uuid: string
  //Base64
  imageData: string
  orderId: number
  createdAt: string
}

//JPEG or PNG up to 5MB, added after the recipe's other photos. A recipe can have up to 10
export const addRecipePhoto = (recipeUuid: string, photo: Blob): Promise<ApiRecipePhoto> => {
  const form = new FormData()
  form.append('photo', photo, 'photo')
  return request('POST', `/recipe/${recipeUuid}/photos`, form)
}

export const deleteRecipePhoto = (recipeUuid: string, photoUuid: string): Promise<void> =>
  request('DELETE', `/recipe/${recipeUuid}/photos/${photoUuid}`)
