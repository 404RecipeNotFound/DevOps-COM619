import { ref, computed } from 'vue'
import type { AuthUser } from './types'
import { getCurrentUser, USE_MOCK_AUTH } from './api'

const user = ref<AuthUser | null>(null)
const sessionReady = ref(false)
let restoreRequest: Promise<void> | null = null

if (typeof localStorage !== 'undefined') {
  localStorage.removeItem('auth.token')
  localStorage.removeItem('auth.user')
}

export const isLoggedIn = computed(() => !!user.value)
export const currentUser = computed(() => user.value)

export const initSession = (): void => {
  localStorage.removeItem('auth.token')
  localStorage.removeItem('auth.user')
}

export const setSession = (newUser: AuthUser | null): void => {
  user.value = newUser
  sessionReady.value = true
}

export const clearSession = (): void => {
  setSession(null)
}

export const getStoredUser = (): AuthUser | null => user.value

export const restoreSession = async (): Promise<void> => {
  if (sessionReady.value) return
  if (USE_MOCK_AUTH) {
    sessionReady.value = true
    return
  }

  if (!restoreRequest) {
    restoreRequest = getCurrentUser()
      .then(setSession)
      .finally(() => {
        restoreRequest = null
      })
  }
  await restoreRequest
}
