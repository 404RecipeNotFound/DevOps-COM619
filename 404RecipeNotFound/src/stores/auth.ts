import { defineStore } from 'pinia'
import {
  isLoggedIn,
  currentUser,
  initSession,
  setSession,
  executeLogin,
  executeRegister,
  executeLogout,
} from '@/auth'
import type { AuthCredentials, RegisterDetails } from '@/auth'
import * as userService from '@/services/user-service'
import type { ProfileChanges } from '@/services/user-service'

export const useAuthStore = defineStore('auth', () => {
  initSession()

  return {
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
      const user = currentUser.value
      if (!user) throw new Error('You need to be signed in to do that.')

      const updated = await userService.updateProfile(changes)
      setSession({ ...user, ...updated })
    },
    logout: async () => {
      await executeLogout()
    },
  }
})
