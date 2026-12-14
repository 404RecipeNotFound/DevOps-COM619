//  GET    /api/v1/user/me/profile-picture       JWT          getMyProfilePicture()        image/png, null when there is none (404)
//  GET    /api/v1/user/{userUuid}/profile-picture   JWT      getProfilePicture(userUuid)  image/png, null when there is none (404)
//  PUT    /api/v1/user/me/profile-picture       JWT + CSRF   setProfilePicture(file)      multipart, field "picture"
//  DELETE /api/v1/user/me/profile-picture       JWT + CSRF   deleteProfilePicture()
//ProfilePictureController. The backend takes PNG or JPEG (JPEG is converted to PNG), up to 4096px each way and 5MB.
//Anything else is a 400. Names are changed through AccountApiHandler.
import { ApiError } from '../core/api-error'
import { AuthenticatedApiHandler } from '../core/api-handler'
import type { TokenStore } from '../core/token-store'

export class UserApiHandler extends AuthenticatedApiHandler {
  constructor(tokens?: TokenStore) {
    super('/user', tokens)
  }

  getMyProfilePicture(): Promise<Blob | null> {
    return this.picture('/me/profile-picture')
  }

  //anyone's picture, e.g. a comment's author. It needs a JWT, so it can't be used as a plain <img src>
  getProfilePicture(userUuid: string): Promise<Blob | null> {
    return this.picture(`/${userUuid}/profile-picture`)
  }

  setProfilePicture(picture: Blob): Promise<void> {
    const form = new FormData()
    form.append('picture', picture)
    return this.put<void>('/me/profile-picture', form)
  }

  deleteProfilePicture(): Promise<void> {
    return this.delete('/me/profile-picture')
  }

  private async picture(path: string): Promise<Blob | null> {
    try {
      return await this.get<Blob>(path, { responseType: 'blob' })
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) return null
      throw e
    }
  }
}
