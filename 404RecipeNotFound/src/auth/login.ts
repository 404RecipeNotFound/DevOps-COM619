import type { AuthCredentials, AuthUser } from './types'
import { ApiError, login } from './api'
import { refreshSession } from './session'
import { clearToken, setToken } from './token'

export const validateLogin = (credentials: AuthCredentials): string => {
  if (!credentials.email) return 'Please enter your email address.'
  if (!credentials.password) return 'Please enter your password.'
  return ''
}

export const loginErrorMessage = (e: unknown): string => {
  //the backend can answer a wrong password with either
  if (e instanceof ApiError && (e.status === 401 || e.status === 403)) {
    return 'Email address or password is incorrect.'
  }
  return 'Something went wrong, please try again.'
}

//logging in gives back a token, then /api/v1/auth/me tells us who that is
export const executeLogin = async (credentials: AuthCredentials): Promise<AuthUser> => {
  //a leftover token the backend no longer accepts would make it refuse the login too
  clearToken()
  try {
    const { token, expiresIn } = await login({
      emailAddress: credentials.email,
      password: credentials.password,
    })
    setToken(token, expiresIn)
    const user = await refreshSession()
    if (!user) throw new Error('Signed in, but the session could not be loaded.')
    return user
  } catch (e) {
    throw new Error(loginErrorMessage(e))
  }
}
