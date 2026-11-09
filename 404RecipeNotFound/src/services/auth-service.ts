//TODO: the backend isn't built yet. Once it is, set VITE_API_URL in a .env.local file (e.g. VITE_API_URL=http://localhost:3000)
//and these functions will hit the real endpoints. Until then, leaving VITE_API_URL unset uses the mock below.
//Expected API:
//  POST {VITE_API_URL}/api/auth/login     body: { email, password }  ->  { token, user }
//  POST {VITE_API_URL}/api/auth/register  body: { name, email, password }  ->  { token, user }

export interface AuthUser {
  id: string
  email: string
  name?: string
  avatarUrl?: string
  //ISO date string of when the account was made, e.g. "2024-10-01T12:00:00Z"
  createdAt?: string
}

export interface AuthResponse {
  token: string
  user: AuthUser
}

export interface AuthCredentials {
  email: string
  password: string
}

export interface RegisterDetails extends AuthCredentials {
  name: string
}

const API_URL = import.meta.env.VITE_API_URL as string | undefined

const post = async (
  path: string,
  body: AuthCredentials | RegisterDetails,
): Promise<AuthResponse> => {
  const response = await fetch(API_URL + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

  //try to pull an error message out of the response, otherwise fall back to a generic one
  if (!response.ok) {
    const data = await response.json().catch(() => null)
    throw new Error(data?.message ?? 'Something went wrong, please try again.')
  }

  return response.json()
}

//fake response so the form can be used before the backend exists - remove once the API is live
const mockAuth = async (credentials: AuthCredentials | RegisterDetails): Promise<AuthResponse> => {
  await new Promise((resolve) => setTimeout(resolve, 500))
  return {
    token: 'mock-token',
    user: {
      id: 'mock-user',
      email: credentials.email,
      name: 'name' in credentials ? credentials.name : undefined,
      createdAt: new Date().toISOString(),
    },
  }
}

export const login = (credentials: AuthCredentials) =>
  API_URL ? post('/api/auth/login', credentials) : mockAuth(credentials)

export const register = (details: RegisterDetails) =>
  API_URL ? post('/api/auth/register', details) : mockAuth(details)
