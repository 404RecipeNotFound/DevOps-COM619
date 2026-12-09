//Authentication and account
//  POST /api/v1/auth/signup   public          signup(details)
//  POST /api/v1/auth/login    public          login(credentials)
//  GET  /api/v1/auth/me       authenticated   getMe()
//There's no logout endpoint, signing out is just forgetting the token.
import { ApiError, request } from './client'

export interface SignupInput {
  emailAddress: string
  password: string
  firstName: string
  surname: string
}

export interface LoginInput {
  emailAddress: string
  password: string
}

export interface LoginResult {
  token: string
  //how long the token lasts, in milliseconds
  expiresIn: number
}

export interface ApiUser {
  uuid: string
  email: string
  firstName: string
  surname: string
  //Base64
  profilePictureThumbnail: string | null
  createdAt: string
}

//creates the account but doesn't sign in, call login next
export const signup = (details: SignupInput): Promise<ApiUser> =>
  request('POST', '/api/v1/auth/signup', details)

export const login = (credentials: LoginInput): Promise<LoginResult> =>
  request('POST', '/api/v1/auth/login', credentials)

//the signed in account, or null when the token is missing or no longer accepted
export const getMe = async (): Promise<ApiUser | null> => {
  try {
    //a token the backend can't read can come back as an empty 200
    return (await request<ApiUser | undefined>('GET', '/api/v1/auth/me')) ?? null
  } catch (e) {
    if (e instanceof ApiError && (e.status === 401 || e.status === 403)) return null
    throw e
  }
}
