import type { RegisterDetails, AuthResponse } from './types'
import { mockAuth, postAuth, USE_MOCK_AUTH } from './api'
import { executeLogin } from './login'
import { setSession } from './session'

export const validateRegister = (
  details: RegisterDetails,
  confirmPassword?: string,
): string => {
  if (!details.username.trim()) return 'Please choose a username.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(details.email)) {
    return 'Please enter a valid email address.'
  }
  if (!details.password) return 'Please enter your password.'
  if (
    details.password.length < 8 ||
    details.password.length > 25 ||
    !/[A-Z]/.test(details.password) ||
    !/[a-z]/.test(details.password) ||
    !/\d/.test(details.password)
  ) {
    return 'Password must be 8–25 characters and include uppercase, lowercase, and a number.'
  }
  if (confirmPassword !== undefined && details.password !== confirmPassword) {
    return 'Passwords do not match.'
  }
  return ''
}

export const executeRegister = async (details: RegisterDetails): Promise<AuthResponse> => {
  if (USE_MOCK_AUTH) {
    const response = await mockAuth(details)
    setSession(response.user)
    return response
  }

  await postAuth('/recipe/signup', {
    username: details.username.trim(),
    emailAddress: details.email,
    password: details.password,
  })
  const response = await executeLogin({
    username: details.username.trim(),
    password: details.password,
  })
  setSession(response.user)
  return response
}
