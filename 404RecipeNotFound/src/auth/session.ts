import { ref, computed } from 'vue'
import type { AuthUser } from './types'
import { ApiError, authApi, userApi, type UserDetailDto } from '@/api'
import { blobToDataUrl } from '@/utils/base64-image'

//The JWT from sign in is held by the api token store (src/api/core/token-store.ts). Who it belongs to is only
//ever known by asking GET /api/v1/auth/me, so the user is kept in memory here and re-fetched on page load.
const user = ref<AuthUser | null>(null)

export const isLoggedIn = computed(() => !!user.value)
export const currentUser = computed(() => user.value)

//once set or cleared on purpose (sign in, sign out, tests), the start up check mustn't overwrite it
let known = false

export const setSession = (newUser: AuthUser): void => {
  known = true
  user.value = newUser
}

//forgets the user and the token
export const clearSession = (): void => {
  known = true
  user.value = null
  authApi.logOut()
}

export const getStoredUser = (): AuthUser | null => user.value

//turns the backend's UserDetailDto into the shape the pages use
export const toAuthUser = (me: UserDetailDto, avatarUrl?: string): AuthUser => {
  const firstName = me.firstName ?? undefined
  const surname = me.surname ?? undefined
  const name = [firstName, surname].filter(Boolean).join(' ')
  return {
    id: me.uuid,
    username: me.email,
    email: me.email,
    firstName,
    surname,
    name: name || undefined,
    avatarUrl,
    createdAt: me.createdAt,
  }
}

//asks the backend who is signed in. null when there's no token, or the backend rejects it
export const fetchCurrentUser = async (): Promise<AuthUser | null> => {
  if (!authApi.hasToken()) return null
  try {
    const [me, picture] = await Promise.all([
      authApi.me(),
      //a missing or unreadable picture just means the default avatar
      userApi.getMyProfilePicture().catch(() => null),
    ])
    return toAuthUser(me, picture ? await blobToDataUrl(picture) : undefined)
  } catch (e) {
    //401, or 403 for an expired or tampered token: the stored token is no good, so drop it
    if (e instanceof ApiError && (e.status === 401 || e.status === 403)) {
      authApi.logOut()
      return null
    }
    throw e
  }
}

//re-reads the session from the backend, e.g. after signing in or changing the profile picture
export const refreshSession = async (): Promise<AuthUser | null> => {
  const fresh = await fetchCurrentUser()
  if (fresh) setSession(fresh)
  else clearSession()
  return fresh
}

let restoring: Promise<void> | null = null

//checks the stored token once when the app starts, the router waits for this before its first navigation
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
