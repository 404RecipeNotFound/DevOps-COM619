//The signed in user's profile, through /account (see src/auth/api/account.ts).
//Names and the picture are saved by separate requests, so only what changed is sent.
import { ApiError, updateAccount, updateProfilePicture } from '@/auth/api'
import { refreshSession, type AuthUser } from '@/auth'

export interface ProfileChanges {
  firstName: string
  surname: string
  avatar?: File
}

const profileErrorMessage = (e: unknown) => {
  if (e instanceof ApiError) {
    if (e.status === 401 || e.status === 403) return 'You need to be signed in to do that.'
    //the backend doesn't have these endpoints yet
    if (e.status === 404) return 'Your profile cannot be saved yet, please try again later.'
    if (e.status === 413) return 'That picture is too large.'
    if (e.status === 400) return e.message
  }
  return 'Something went wrong, please try again.'
}

//saves the profile and refreshes the signed in user
export const saveProfile = async (user: AuthUser, changes: ProfileChanges): Promise<void> => {
  const { firstName, surname, avatar } = changes
  const nameChanged = firstName !== user.firstName || surname !== user.surname
  try {
    if (nameChanged) await updateAccount({ firstName, surname })
  } catch (e) {
    throw new Error(profileErrorMessage(e))
  }

  try {
    if (avatar) await updateProfilePicture(avatar)
  } catch (e) {
    //the name is already saved by now, so the page needs to show it
    if (nameChanged) await refreshSession().catch(() => {})
    throw new Error(
      nameChanged
        ? `Your name was saved, but not your picture. ${profileErrorMessage(e)}`
        : profileErrorMessage(e),
    )
  }

  try {
    await refreshSession()
  } catch {
    throw new Error('Your profile was saved, but could not be reloaded. Please refresh the page.')
  }
}
