import { ref, computed, watch } from 'vue'
import type { AuthUser } from './types'
import { getMe } from './api'
import { clearToken, getToken, storedToken } from './token'
import { toDataUrl } from '@/utils/base64-image'

//Only the token is stored in the browser. Who it belongs to is asked from GET /api/v1/auth/me when the app starts.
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
  clearToken()
  user.value = null
}

//the token is thrown away once it expires, so the page should show them as signed out too
watch(
  storedToken,
  (token) => {
    if (!token) user.value = null
  },
  { flush: 'sync' },
)

//asks the backend who is signed in. null when there's no token, or it's no longer accepted
export const fetchCurrentUser = async (): Promise<AuthUser | null> => {
  if (!getToken()) return null
  const me = await getMe()
  if (!me) return null

  return {
    id: me.uuid,
    email: me.email,
    firstName: me.firstName,
    surname: me.surname,
    name: `${me.firstName} ${me.surname}`.trim(),
    avatarUrl: me.profilePictureThumbnail ? toDataUrl(me.profilePictureThumbnail) : undefined,
    createdAt: me.createdAt,
  }
}

//re-reads the session from the backend, e.g. after signing in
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
