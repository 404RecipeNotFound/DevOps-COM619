//the signed in account, built from GET /api/v1/auth/me
export interface AuthUser {
  //the account's uuid, the only id the backend gives out for a user
  id: string
  //the backend identifies accounts by email, so this is the email address too
  username: string
  email: string
  firstName?: string
  surname?: string
  //first name and surname together, for showing on the page. Unset when they gave neither
  name?: string
  //the profile picture as a data URL, from GET /api/v1/user/me/profile-picture
  avatarUrl?: string
  //ISO date string of when the account was made, e.g. "2024-10-01T12:00:00"
  createdAt?: string
}

export interface AuthCredentials {
  email: string
  password: string
}

export interface RegisterDetails extends AuthCredentials {
  //the Privacy Policy and Terms of Use checkbox, the backend refuses sign up without it
  agreedToPolicies: boolean
}
