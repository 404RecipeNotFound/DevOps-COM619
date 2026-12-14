//  POST   /api/v1/recipe/{recipeUuid}/photos              JWT + CSRF   addPhoto(recipeUuid, file)   multipart, part "photo"
//  DELETE /api/v1/recipe/{recipeUuid}/photos/{photoUuid}  JWT + CSRF   deletePhoto(recipeUuid, photoUuid)
//RecipePhotoController. Author only. A new photo always goes after the existing ones: there is no endpoint to
//reorder them. JPEG or PNG only, up to 5MB and 10 photos a recipe (409 past that). The backend re-encodes every
//upload and strips its metadata. Photos are read back as part of RecipeDetailDto.
import { AuthenticatedApiHandler } from '../core/api-handler'
import type { TokenStore } from '../core/token-store'
import type { RecipePhotoDto } from '../types/recipe'

export class RecipePhotoApiHandler extends AuthenticatedApiHandler {
  constructor(tokens?: TokenStore) {
    super('/recipe', tokens)
  }

  addPhoto(recipeUuid: string, photo: Blob): Promise<RecipePhotoDto> {
    const form = new FormData()
    form.append('photo', photo)
    return this.post<RecipePhotoDto>(`/${recipeUuid}/photos`, form)
  }

  deletePhoto(recipeUuid: string, photoUuid: string): Promise<void> {
    return this.delete(`/${recipeUuid}/photos/${photoUuid}`)
  }
}
