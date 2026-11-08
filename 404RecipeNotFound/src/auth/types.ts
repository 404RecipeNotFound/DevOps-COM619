export interface AuthUser {
  id: string
  email: string
  name?: string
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
