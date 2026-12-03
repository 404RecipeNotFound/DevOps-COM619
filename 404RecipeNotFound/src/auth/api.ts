import type {
  AuthCredentials,
  AuthResponse,
  GithubAuthRequest,
  RegisterDetails,
} from './types'

const API_URL = import.meta.env.VITE_API_URL as string | undefined

export const postAuth = async (
  path: string,
  body: AuthCredentials | RegisterDetails | GithubAuthRequest,
): Promise<AuthResponse> => {
  const response = await fetch(API_URL + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

  if (!response.ok) {
    const data = await response.json().catch(() => null)
    throw new Error(data?.message ?? 'Something went wrong, please try again.')
  }

  return response.json()
}

export const mockAuth = async (
  credentials: AuthCredentials | RegisterDetails,
): Promise<AuthResponse> => {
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
