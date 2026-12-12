//The signed in user's account details, through /api/v1/user (see src/api/handlers/user-api-handler.ts).
//Names and the picture live on the user itself, there is no separate profile. Only the picture can be changed:
//the backend has no endpoint for names yet.
import { ApiError, userApi } from '@/api'
import { refreshSession, type AuthUser } from '@/auth'

const pictureErrorMessage = (e: unknown) => {
  if (e instanceof ApiError) {
    if (e.status === 401) return 'You need to be signed in to do that.'
    if (e.status === 400)
      return 'Please choose a PNG or JPEG image, no larger than 4096 pixels across.'
    if (e.status === 413) return 'Please choose a smaller image.'
    if (e.isNetworkError) return e.message
  }
  return 'Something went wrong, please try again.'
}

//uploads a new profile picture and returns the refreshed signed in user
export const saveProfilePicture = async (picture: File): Promise<AuthUser> => {
  try {
    await userApi.setProfilePicture(picture)
    const refreshed = await refreshSession()
    if (!refreshed) throw new ApiError(401, 'Signed out')
    return refreshed
  } catch (e) {
    throw new Error(pictureErrorMessage(e))
  }
}
