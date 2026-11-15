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
