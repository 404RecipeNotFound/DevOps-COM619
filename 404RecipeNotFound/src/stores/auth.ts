import { defineStore } from 'pinia'
import {
  isLoggedIn,
  currentUser,
  currentToken,
  initSession,
  setSession,
  clearSession,
  executeLogin,
  executeRegister,
} from '@/auth'
import type { AuthCredentials, RegisterDetails } from '@/auth'
import * as userService from '@/services/user-service'
import type { ProfileChanges } from '@/services/user-service'

export const useAuthStore = defineStore('auth', () => {
  initSession()

  return {
    token: currentToken,
    user: currentUser,
    isLoggedIn,
    setSession,
    login: async (credentials: AuthCredentials) => {
      return executeLogin(credentials)
    },
    register: async (details: RegisterDetails) => {
      return executeRegister(details)
    },
    updateProfile: async (changes: ProfileChanges) => {
      const token = currentToken.value
      const user = currentUser.value
      if (!token || !user) throw new Error('You need to be signed in to do that.')

      const updated = await userService.updateProfile(token, changes)
      setSession(token, { ...user, ...updated })
    },
    logout: () => {
      clearSession()
    },
  }
})
