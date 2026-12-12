//  GET    /api/v1/user/me/profile-picture       JWT          getMyProfilePicture()     image/png, null when there is none (404)
//  PUT    /api/v1/user/me/profile-picture       JWT + CSRF   setProfilePicture(file)   multipart, field "picture"
//  DELETE /api/v1/user/me/profile-picture       JWT + CSRF   deleteProfilePicture()
//The backend takes PNG or JPEG (JPEG is converted to PNG), up to 4096px each way and 5MB. Anything else is a 400.
//GET /api/v1/user/{userUuid}/profile-picture also exists for other users. There is no endpoint for changing names yet.
import { ApiError } from '../core/api-error'
import { AuthenticatedApiHandler } from '../core/api-handler'
import type { TokenStore } from '../core/token-store'

export class UserApiHandler extends AuthenticatedApiHandler {
  constructor(tokens?: TokenStore) {
    super('/user', tokens)
  }

  async getMyProfilePicture(): Promise<Blob | null> {
    try {
      return await this.get<Blob>('/me/profile-picture', { responseType: 'blob' })
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) return null
      throw e
    }
  }

  setProfilePicture(picture: Blob): Promise<void> {
    const form = new FormData()
    form.append('picture', picture)
    return this.put<void>('/me/profile-picture', form)
  }

  deleteProfilePicture(): Promise<void> {
    return this.delete('/me/profile-picture')
  }
}
