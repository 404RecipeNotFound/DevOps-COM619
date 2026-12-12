import type { RegisterDetails, AuthUser } from './types'
import { ApiError, authApi } from '@/api'
import { executeLogin } from './login'
import { isValidEmail } from '@/utils/validation/email-validation'

export const PASSWORD_HINT =
  'Use 8-25 characters, with an uppercase letter, a lowercase letter and a number.'

//the backend doesn't check passwords yet, so these rules are only enforced here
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
  if (!isValidEmail(details.email)) return 'Please enter a valid email address.'
  const passwordError = validatePassword(details.password)
  if (passwordError) return passwordError
  if (confirmPassword !== undefined && details.password !== confirmPassword) {
    return 'Passwords do not match.'
  }
  if (!details.agreedToPolicies) return 'Please agree to the Privacy Policy and Terms of Use.'
  return ''
}

const registerErrorMessage = (e: unknown): string => {
  if (e instanceof ApiError) {
    //409 is what the backend should send for a taken email. It currently fails the insert with a 500, which
    //can't be told apart from any other server error
    if (e.status === 409) return 'That email address is already in use.'
    //400 carries a readable reason, e.g. "You must agree to the privacy policy to sign up"
    if (e.status === 400) return e.problem?.detail || 'Please check your details and try again.'
    if (e.isNetworkError) return e.message
  }
  return 'Something went wrong, please try again. If you already have an account, try signing in.'
}

//names aren't asked for here, they can be added on the account page. signup doesn't sign in on its own, so log straight in afterwards
export const executeRegister = async (details: RegisterDetails): Promise<AuthUser> => {
  try {
    await authApi.signUp({
      emailAddress: details.email,
      password: details.password,
      agreedToPrivacyPolicy: details.agreedToPolicies,
      agreedToTermsOfService: details.agreedToPolicies,
    })
  } catch (e) {
    throw new Error(registerErrorMessage(e))
  }
  return executeLogin({ email: details.email, password: details.password })
}
