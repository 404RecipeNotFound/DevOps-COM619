//TODO: remove once the sign in and sign up forms are linked to the real API in ./api.ts.
//The /api/auth/* routes below never existed on the Spring backend (it uses /recipe/login and /recipe/signup with an
//HttpOnly cookie, see docs/BACKEND_API.md), so in practice only mockAuth runs. Kept so the current UI still works.
import type { AuthCredentials, AuthResponse, RegisterDetails } from './types'

const API_URL = import.meta.env.VITE_API_URL as string | undefined

export const postAuth = async (
  path: string,
  body: AuthCredentials | RegisterDetails,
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
