import type { AuthCredentials, AuthResponse, RegisterDetails } from './types'

const API_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ?? ''
export const USE_MOCK_AUTH = import.meta.env.VITE_USE_MOCK_AUTH === 'true'

interface LoginRequest {
  username: string
  password: string
}

interface SignupRequest extends LoginRequest {
  emailAddress: string
}

export const getCsrfToken = async (): Promise<string> => {
  const response = await fetch(`${API_URL}/recipe/csrf`, {
    credentials: 'same-origin',
  })

  if (!response.ok) {
    throw new Error('Could not prepare a secure request. Please try again.')
  }

  const data = (await response.json()) as { token?: string }
  if (!data.token) {
    throw new Error('The server did not provide a CSRF token.')
  }
  return data.token
}

const requestError = (status: number, operation: 'login' | 'register' | 'logout'): Error => {
  if (status === 401 && operation === 'login') {
    return new Error('Username or password is incorrect.')
  }
  if (status === 409 && operation === 'register') {
    return new Error('That username or email is already in use.')
  }
  if (status === 400 && operation === 'register') {
    return new Error(
      'Please check your username, email, and password. Passwords must be 8–25 characters and include uppercase, lowercase, and a number.',
    )
  }
  return new Error('Something went wrong, please try again.')
}

export const postAuth = async (
  path: '/recipe/login' | '/recipe/signup' | '/recipe/logout',
  body?: LoginRequest | SignupRequest,
): Promise<void> => {
  const csrfToken = await getCsrfToken()
  const response = await fetch(`${API_URL}${path}`, {
    method: 'POST',
    credentials: 'same-origin',
    headers: {
      ...(body && { 'Content-Type': 'application/json' }),
      'X-XSRF-TOKEN': csrfToken,
    },
    ...(body && { body: JSON.stringify(body) }),
  })

  if (!response.ok) {
    const operation = path.endsWith('/login')
      ? 'login'
      : path.endsWith('/signup')
        ? 'register'
        : 'logout'
    throw requestError(response.status, operation)
  }
}

export const mockAuth = async (
  credentials: AuthCredentials | RegisterDetails,
): Promise<AuthResponse> => {
  await new Promise((resolve) => setTimeout(resolve, 500))
  return {
    user: {
      id: 'mock-user',
      username: 'username' in credentials ? credentials.username : undefined,
      email: 'email' in credentials ? credentials.email : credentials.username,
      createdAt: new Date().toISOString(),
    },
  }
}

export const getCurrentUser = async (): Promise<AuthResponse['user'] | null> => {
  const response = await fetch(`${API_URL}/recipe/me`, {
    credentials: 'same-origin',
  })

  if (response.status === 401) return null
  if (!response.ok) {
    throw new Error('Could not check your sign-in status. Please try again.')
  }

  const data = (await response.json()) as { username?: string; email?: string }
  if (!data.username || !data.email) {
    throw new Error('The server returned an invalid user profile.')
  }

  return {
    id: data.username,
    username: data.username,
    email: data.email,
  }
}

export const logoutFromApi = async (): Promise<void> => {
  await postAuth('/recipe/logout')
}
