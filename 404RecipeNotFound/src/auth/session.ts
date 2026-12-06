import { ref, computed } from 'vue'
import type { AuthUser } from './types'
import { ApiError, getMe, getMyProfile } from './api'
import { toDataUrl } from '@/utils/base64-image'

//The login lives in an HttpOnly cookie the page can't read, so who's signed in is only ever known by asking
//GET /recipe/me. Nothing about the session is stored in the browser.
const user = ref<AuthUser | null>(null)

export const isLoggedIn = computed(() => !!user.value)
export const currentUser = computed(() => user.value)

//once set or cleared on purpose (sign in, sign out, tests), the start up check mustn't overwrite it
let known = false

export const setSession = (newUser: AuthUser): void => {
  known = true
  user.value = newUser
}

export const clearSession = (): void => {
  known = true
  user.value = null
}

export const getStoredUser = (): AuthUser | null => user.value

//asks the backend who is signed in, with their profile if they have one. null when the cookie is missing or expired
export const fetchCurrentUser = async (): Promise<AuthUser | null> => {
  const me = await getMe()
  if (!me) return null

  const account: AuthUser = {
    id: me.username,
    username: me.username,
    email: me.email,
    profileId: me.profileId,
  }
  if (me.profileId === null) return account

  try {
    const profile = await getMyProfile()
    return {
      ...account,
      firstName: profile.first_name,
      surname: profile.surname,
      name: `${profile.first_name} ${profile.surname}`.trim(),
      avatarUrl: profile.profile_picture_thumbnail
        ? toDataUrl(profile.profile_picture_thumbnail)
        : undefined,
      createdAt: profile.created_at,
    }
  } catch (e) {
    //still signed in even if the profile can't be loaded, they just get their username instead
    if (e instanceof ApiError) return account
    throw e
  }
}

//re-reads the session from the backend, e.g. after signing in or saving the profile
export const refreshSession = async (): Promise<AuthUser | null> => {
  const fresh = await fetchCurrentUser()
  if (fresh) setSession(fresh)
  else clearSession()
  return fresh
}

let restoring: Promise<void> | null = null

//checks the cookie once when the app starts, the router waits for this before its first navigation
export const restoreSession = (): Promise<void> => {
  restoring ??= known
    ? Promise.resolve()
    : fetchCurrentUser()
        .then((fresh) => {
          if (!known) user.value = fresh
        })
        //no backend or no network, treat them as signed out
        .catch(() => {})
  return restoring
}
