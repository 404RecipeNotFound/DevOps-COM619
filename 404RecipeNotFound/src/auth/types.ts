//the signed in account, built from GET /recipe/me plus the profile (if they've made one)
export interface AuthUser {
  //the username, which is what the backend identifies accounts by
  id: string
  username: string
  email: string
  //null until they've set up their profile, which recipes, comments and reactions need
  profileId: number | null
  firstName?: string
  surname?: string
  //first name and surname together, for showing on the page
  name?: string
  //the profile picture as a data URL
  avatarUrl?: string
  //ISO date string of when the profile was made, e.g. "2024-10-01T12:00:00Z"
  createdAt?: string
}

export interface AuthCredentials {
  username: string
  password: string
}

export interface RegisterDetails extends AuthCredentials {
  email: string
}
