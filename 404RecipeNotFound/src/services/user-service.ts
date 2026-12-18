//The signed in user's account details. Names and the picture live on the user itself, there is no separate profile.
//The picture goes through /api/v1/user (ProfilePictureController, src/api/handlers/user-api-handler.ts) and the name
//through PUT /api/v1/account/profile (UserProfileController, src/api/handlers/account-api-handler.ts).
import { ApiError, accountApi, userApi } from '@/api'
import { refreshSession, type AuthUser } from '@/auth'

//the backend's limit (UserProfilePolicy)
export const NAME_MAX_LENGTH = 255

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

const nameErrorMessage = (e: unknown) => {
  if (e instanceof ApiError) {
    if (e.status === 401) return 'You need to be signed in to do that.'
    //the backend says which name was wrong and why, e.g. "surname must not be blank"
    if (e.status === 400) return `Your name was not accepted: ${e.message}`
    if (e.status === 404) return 'Changing your name is not available yet.'
    if (e.isNetworkError) return e.message
  }
  return 'Something went wrong, please try again.'
}

const refreshed = async (options: { refreshPicture?: boolean } = {}): Promise<AuthUser> => {
  const user = await refreshSession(options)
  if (!user) throw new ApiError(401, 'Signed out')
  return user
}

//uploads a new profile picture and returns the refreshed signed in user
export const saveProfilePicture = async (picture: File): Promise<AuthUser> => {
  try {
    await userApi.setProfilePicture(picture)
    //the cached picture is out of date now, so fetch the one the backend saved
    return await refreshed({ refreshPicture: true })
  } catch (e) {
    throw new Error(pictureErrorMessage(e))
  }
}

const deleteErrorMessage = (e: unknown) => {
  if (e instanceof ApiError) {
    if (e.status === 401 || e.status === 403) return 'You need to be signed in to do that.'
    if (e.isNetworkError) return e.message
  }
  return 'Your account could not be deleted, please try again.'
}

//permanently deletes the signed in user's account, with their recipes, comments, likes and favourites.
//it doesn't sign them out: the caller does that once this has worked
export const deleteAccount = async (): Promise<void> => {
  try {
    await accountApi.deleteAccount()
  } catch (e) {
    throw new Error(deleteErrorMessage(e))
  }
}

//changes the user's first name and surname (both required) and returns the refreshed signed in user
export const saveName = async (firstName: string, surname: string): Promise<AuthUser> => {
  try {
    await accountApi.updateProfile({ firstName, surname })
    return await refreshed()
  } catch (e) {
    throw new Error(nameErrorMessage(e))
  }
}
