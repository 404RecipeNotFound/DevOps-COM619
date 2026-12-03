import { defineStore } from 'pinia'
import {
  isLoggedIn,
  currentUser,
  setSession,
  clearSession,
  executeLogin,
  executeRegister,
} from '@/auth'
import type { AuthCredentials, RegisterDetails } from '@/auth'
import { saveProfile, type ProfileChanges } from '@/services/user-service'

export const useAuthStore = defineStore('auth', () => {
  return {
    user: currentUser,
    isLoggedIn,
    setSession,
    login: (credentials: AuthCredentials) => executeLogin(credentials),
    register: (details: RegisterDetails) => executeRegister(details),
    updateProfile: async (changes: ProfileChanges) => {
      const user = currentUser.value
      if (!user) throw new Error('You need to be signed in to do that.')
      await saveProfile(user, changes)
    },
    logout: () => {
      clearSession()
    },
  }
})
