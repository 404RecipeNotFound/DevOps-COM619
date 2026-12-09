import type { RegisterDetails, AuthUser } from './types'
import { ApiError, signup } from './api'
import { executeLogin } from './login'
import { clearToken } from './token'
import { isValidEmail } from '@/utils/validation/email-validation'

export const PASSWORD_HINT =
  'Use 8-25 characters, with an uppercase letter, a lowercase letter and a number.'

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
  if (!details.firstName) return 'Please enter your first name.'
  if (!details.surname) return 'Please enter your surname.'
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
  //the backend doesn't say why it refused, but an email that's already registered is the usual reason
  if (e instanceof ApiError) {
    return 'We could not create your account. That email address may already be in use.'
  }
  return 'Something went wrong, please try again.'
}

//signup doesn't sign in on its own, so log straight in afterwards
export const executeRegister = async (details: RegisterDetails): Promise<AuthUser> => {
  clearToken()
  try {
    await signup({
      emailAddress: details.email,
      password: details.password,
      firstName: details.firstName,
      surname: details.surname,
    })
  } catch (e) {
    throw new Error(registerErrorMessage(e))
  }
  return executeLogin({ email: details.email, password: details.password })
}
