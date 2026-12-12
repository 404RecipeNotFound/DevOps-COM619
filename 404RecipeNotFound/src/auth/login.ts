import type { AuthCredentials, AuthUser } from './types'
import { ApiError, authApi } from '@/api'
import { refreshSession } from './session'
import { isValidEmail } from '@/utils/validation/email-validation'

export const validateLogin = (credentials: AuthCredentials): string => {
  if (!credentials.email) return 'Please enter your email address.'
  if (!isValidEmail(credentials.email)) return 'Please enter a valid email address.'
  if (!credentials.password) return 'Please enter your password.'
  return ''
}

export const loginErrorMessage = (e: unknown): string => {
  if (e instanceof ApiError) {
    if (e.status === 401) return 'Email or password is incorrect.'
    if (e.status === 400) return 'Please enter your email address and password.'
    if (e.isNetworkError) return e.message
  }
  return 'Something went wrong, please try again.'
}

//POST /api/v1/auth/login stores the JWT, then /api/v1/auth/me tells us who that is
export const executeLogin = async (credentials: AuthCredentials): Promise<AuthUser> => {
  try {
    await authApi.logIn({ emailAddress: credentials.email, password: credentials.password })
    const user = await refreshSession()
    if (!user) throw new Error('Signed in, but the session could not be loaded.')
    return user
  } catch (e) {
    throw new Error(loginErrorMessage(e))
  }
}
