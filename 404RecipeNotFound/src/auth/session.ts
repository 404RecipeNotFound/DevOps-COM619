import { ref, computed } from 'vue'
import type { AuthUser } from './types'

export const TOKEN_KEY = 'auth.token'
export const USER_KEY = 'auth.user'

const token = ref<string | null>(localStorage.getItem(TOKEN_KEY))
const storedUser = localStorage.getItem(USER_KEY)
const user = ref<AuthUser | null>(storedUser ? JSON.parse(storedUser) : null)

export const isLoggedIn = computed(() => !!token.value)
export const currentUser = computed(() => user.value)
export const currentToken = computed(() => token.value)

export const initSession = (): void => {
  token.value = localStorage.getItem(TOKEN_KEY)
  const raw = localStorage.getItem(USER_KEY)
  user.value = raw ? JSON.parse(raw) : null
}

export const setSession = (newToken: string, newUser: AuthUser): void => {
  token.value = newToken
  user.value = newUser
  localStorage.setItem(TOKEN_KEY, newToken)
  localStorage.setItem(USER_KEY, JSON.stringify(newUser))
}

export const clearSession = (): void => {
  token.value = null
  user.value = null
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}

export const getStoredToken = (): string | null => token.value
export const getStoredUser = (): AuthUser | null => user.value
