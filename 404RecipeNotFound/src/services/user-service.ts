//The signed in user's profile, through /recipe/me/profile (see src/auth/api/profile.ts).
//Signup only makes the account, so the first save here creates the profile and later saves update it.
import { ApiError, createMyProfile, updateMyProfile } from '@/auth/api'
import { refreshSession, type AuthUser } from '@/auth'
import { readAsDataUrl } from '@/utils/read-as-data-url'
import { toBase64 } from '@/utils/base64-image'

export interface ProfileChanges {
  firstName: string
  surname: string
  avatar?: File
}

const profileErrorMessage = (e: unknown) => {
  if (e instanceof ApiError && e.status === 401) return 'You need to be signed in to do that.'
  if (e instanceof ApiError && e.status === 400) {
    return 'Please check your name and picture. Names can be up to 100 characters, pictures up to 2MB.'
  }
  return 'Something went wrong, please try again.'
}

//saves the profile and returns the refreshed signed in user
export const saveProfile = async (user: AuthUser, changes: ProfileChanges): Promise<AuthUser> => {
  //a PUT without a picture clears it, so send the current one back unless there's a new one
  const picture = changes.avatar ? await readAsDataUrl(changes.avatar) : user.avatarUrl
  const profile = {
    firstName: changes.firstName,
    surname: changes.surname,
    ...(picture && { profilePictureThumbnail: toBase64(picture) }),
  }

  try {
    if (user.profileId === null) await createMyProfile(profile)
    else await updateMyProfile(profile)
    //picks up the new profileId after a first save, and whatever the backend actually stored
    const refreshed = await refreshSession()
    if (!refreshed) throw new ApiError(401, 'Signed out')
    return refreshed
  } catch (e) {
    throw new Error(profileErrorMessage(e))
  }
}
