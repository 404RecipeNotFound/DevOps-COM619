import type { AuthCredentials, AuthResponse } from './types'
import { getCurrentUser, mockAuth, postAuth, USE_MOCK_AUTH } from './api'
import { setSession } from './session'

export const validateLogin = (credentials: AuthCredentials): string => {
  if (!credentials.username.trim()) {
    return 'Please enter your username.'
  }
  if (!credentials.password) {
    return 'Please enter your password.'
  }
  return ''
}

export const executeLogin = async (credentials: AuthCredentials): Promise<AuthResponse> => {
  if (USE_MOCK_AUTH) {
    const response = await mockAuth(credentials)
    setSession(response.user)
    return response
  }

  await postAuth('/recipe/login', {
    username: credentials.username.trim(),
    password: credentials.password,
  })
  const user = await getCurrentUser()
  if (!user) {
    throw new Error('Sign-in succeeded, but the server did not recognize the session.')
  }

  setSession(user)
  return { user }
}
