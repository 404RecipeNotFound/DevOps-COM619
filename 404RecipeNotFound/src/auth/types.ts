//the signed in account, built from GET /api/v1/auth/me
export interface AuthUser {
  //the account's uuid, which recipes and comments use to say who wrote them
  id: string
  email: string
  firstName: string
  surname: string
  //first name and surname together, for showing on the page
  name: string
  //the profile picture as a data URL
  avatarUrl?: string
  //ISO date string of when the account was made
  createdAt?: string
}

export interface AuthCredentials {
  email: string
  password: string
}

export interface RegisterDetails extends AuthCredentials {
  firstName: string
  surname: string
}
