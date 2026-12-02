export interface AuthUser {
  id: string
  username?: string
  profileId?: number | null
  email: string
  name?: string
  avatarUrl?: string
  //ISO date string of when the account was made, e.g. "2024-10-01T12:00:00Z"
  createdAt?: string
}

export interface AuthResponse {
  user: AuthUser
}

export interface AuthCredentials {
  username: string
  password: string
}

export interface RegisterDetails extends AuthCredentials {
  email: string
}
