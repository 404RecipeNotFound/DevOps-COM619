import type { RegisterDetails, AuthUser } from './types'
import { ApiError, signup } from './api'
import { executeLogin } from './login'
import { isValidEmail } from '@/utils/validation/email-validation'

export const PASSWORD_HINT =
  'Use 8-25 characters, with an uppercase letter, a lowercase letter and a number.'

//matches the backend's rules, so most mistakes are caught before sending
export const validatePassword = (password: string): string => {
  if (!password) return 'Please enter your password.'
  if (
    password.length < 8 ||
    password.length > 25 ||
    !/[a-z]/.test(password) ||
    !/[A-Z]/.test(password) ||
    !/\d/.test(password)
  ) {
    return 'Password must be 8-25 characters, with an uppercase letter, a lowercase letter and a number.'
  }
  return ''
}

export const validateRegister = (details: RegisterDetails, confirmPassword?: string): string => {
  if (!details.username) return 'Please choose a username.'
  if (/\s/.test(details.username)) return 'Usernames cannot contain spaces.'
  if (!isValidEmail(details.email)) {
    return 'Please enter a valid email address.'
  }
  const passwordError = validatePassword(details.password)
  if (passwordError) return passwordError
  if (confirmPassword !== undefined && details.password !== confirmPassword) {
    return 'Passwords do not match.'
  }
  return ''
}

const registerErrorMessage = (e: unknown): string => {
  if (e instanceof ApiError && e.status === 409) return 'That username or email is already in use.'
  if (e instanceof ApiError && e.status === 400) {
    return 'Please check your username, email and password.'
  }
  return 'Something went wrong, please try again.'
}

//signup doesn't sign in on its own, so log straight in afterwards
export const executeRegister = async (details: RegisterDetails): Promise<AuthUser> => {
  try {
    await signup({
      username: details.username,
      emailAddress: details.email,
      password: details.password,
    })
  } catch (e) {
    throw new Error(registerErrorMessage(e))
  }
  return executeLogin({ username: details.username, password: details.password })
}
