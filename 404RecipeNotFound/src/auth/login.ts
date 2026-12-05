import type { AuthCredentials, AuthResponse } from './types'
import { isValidEmail } from '@/utils/validation/email-validation'
import { postAuth, mockAuth } from './api'
import { setSession } from './session'

const API_URL = import.meta.env.VITE_API_URL as string | undefined

export const validateLogin = (credentials: AuthCredentials): string => {
  if (!isValidEmail(credentials.email)) {
    return 'Please enter a valid email address.'
  }
  if (!credentials.password) {
    return 'Please enter your password.'
  }
  return ''
}

export const executeLogin = async (credentials: AuthCredentials): Promise<AuthResponse> => {
  const response = API_URL
    ? await postAuth('/api/auth/login', credentials)
    : await mockAuth(credentials)

  setSession(response.token, response.user)
  return response
}
