import type { AuthCredentials, AuthUser } from './types'
import { ApiError, login } from './api'
import { refreshSession } from './session'

export const validateLogin = (credentials: AuthCredentials): string => {
  if (!credentials.username) return 'Please enter your username.'
  if (!credentials.password) return 'Please enter your password.'
  return ''
}

export const loginErrorMessage = (e: unknown): string => {
  if (e instanceof ApiError && e.status === 401) return 'Username or password is incorrect.'
  if (e instanceof ApiError && e.status === 400) return 'Please enter your username and password.'
  return 'Something went wrong, please try again.'
}

//POST /recipe/login sets the auth cookie, then /recipe/me tells us who that is
export const executeLogin = async (credentials: AuthCredentials): Promise<AuthUser> => {
  try {
    await login(credentials)
    const user = await refreshSession()
    if (!user) throw new Error('Signed in, but the session could not be loaded.')
    return user
  } catch (e) {
    throw new Error(loginErrorMessage(e))
  }
}
