import type { RegisterDetails, AuthResponse } from './types'
import { isValidEmail } from '@/utils/validation/email-validation'
import { postAuth, mockAuth } from './api'
import { setSession } from './session'

const API_URL = import.meta.env.VITE_API_URL as string | undefined

export const validateRegister = (
  details: RegisterDetails,
  confirmPassword?: string,
): string => {
  if (!details.name.trim()) return 'Please enter your name.'
  if (!isValidEmail(details.email)) {
    return 'Please enter a valid email address.'
  }
  if (!details.password) return 'Please enter your password.'
  if (
    details.password.length < 8 ||
    !/[a-z]/i.test(details.password) ||
    !/\d/.test(details.password)
  ) {
    return 'Password must be at least 8 characters, with a letter and a number.'
  }
  if (confirmPassword !== undefined && details.password !== confirmPassword) {
    return 'Passwords do not match.'
  }
  return ''
}

export const executeRegister = async (details: RegisterDetails): Promise<AuthResponse> => {
  const response = API_URL
    ? await postAuth('/api/auth/register', details)
    : await mockAuth(details)

  setSession(response.token, response.user)
  return response
}
