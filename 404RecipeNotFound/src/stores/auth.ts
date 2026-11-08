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
    logout: () => {
      clearSession()
    },
  }
})
