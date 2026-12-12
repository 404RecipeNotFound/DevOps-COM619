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
import { saveProfilePicture } from '@/services/user-service'

export const useAuthStore = defineStore('auth', () => {
  return {
    user: currentUser,
    isLoggedIn,
    setSession,
    login: (credentials: AuthCredentials) => executeLogin(credentials),
    register: (details: RegisterDetails) => executeRegister(details),
    updateProfilePicture: async (picture: File) => {
      if (!currentUser.value) throw new Error('You need to be signed in to do that.')
      await saveProfilePicture(picture)
    },
    logout: () => {
      clearSession()
    },
  }
})
