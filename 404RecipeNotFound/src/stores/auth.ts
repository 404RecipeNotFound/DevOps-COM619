import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import * as authService from '@/services/auth-service'
import type { AuthCredentials, AuthUser, RegisterDetails } from '@/services/auth-service'
import * as userService from '@/services/user-service'
import type { ProfileChanges } from '@/services/user-service'

const TOKEN_KEY = 'auth.token'
const USER_KEY = 'auth.user'

export const useAuthStore = defineStore('auth', () => {
  //load any existing session from localStorage so a refresh doesn't log the user out
  const token = ref<string | null>(localStorage.getItem(TOKEN_KEY))
  const storedUser = localStorage.getItem(USER_KEY)
  const user = ref<AuthUser | null>(storedUser ? JSON.parse(storedUser) : null)

  const isLoggedIn = computed(() => !!token.value)

  function setSession(newToken: string, newUser: AuthUser) {
    token.value = newToken
    user.value = newUser
    localStorage.setItem(TOKEN_KEY, newToken)
    localStorage.setItem(USER_KEY, JSON.stringify(newUser))
  }

  async function login(credentials: AuthCredentials) {
    const response = await authService.login(credentials)
    setSession(response.token, response.user)
  }

  //registering logs the user straight in
  async function register(details: RegisterDetails) {
    const response = await authService.register(details)
    setSession(response.token, response.user)
  }

  async function updateProfile(changes: ProfileChanges) {
    if (!token.value || !user.value) throw new Error('You need to be signed in to do that.')

    const updated = await userService.updateProfile(token.value, changes)
    setSession(token.value, { ...user.value, ...updated })
  }

  function logout() {
    token.value = null
    user.value = null
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
  }

  return { token, user, isLoggedIn, login, register, updateProfile, logout }
})
