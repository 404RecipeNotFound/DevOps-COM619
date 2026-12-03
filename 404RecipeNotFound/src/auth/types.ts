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

//sent to /api/auth/github after GitHub redirects back with a code
export interface GithubAuthRequest {
  code: string
  //the redirect_uri used to get the code, GitHub needs the same one when swapping it for a token
  redirectUri: string
}
