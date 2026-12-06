//Authentication and account
//  POST /recipe/signup   public + CSRF        signup(details)
//  POST /recipe/login    public + CSRF        login(credentials)
//  POST /recipe/logout   public + CSRF        logout()
//  GET  /recipe/me       authenticated        getMe()
import { ApiError, request } from './client'

export interface SignupInput {
  username: string
  emailAddress: string
  //8-25 characters with uppercase, lowercase and a number
  password: string
}

export interface LoginInput {
  username: string
  password: string
}

export interface CurrentUser {
  username: string
  email: string
  //null until the account has created its profile
  profileId: number | null
}

//creates the account but doesn't sign in, call login next. 409 means the username or email is taken
export const signup = (details: SignupInput): Promise<void> =>
  request('POST', '/signup', details).then(() => undefined)

//sets the HttpOnly AUTH_TOKEN cookie, nothing comes back in the body. 401 means wrong username or password
export const login = (credentials: LoginInput): Promise<void> =>
  request('POST', '/login', credentials).then(() => undefined)

//expires the auth cookie
export const logout = (): Promise<void> => request('POST', '/logout')

//the signed in account, or null when there's no valid cookie
export const getMe = async (): Promise<CurrentUser | null> => {
  try {
    return await request<CurrentUser>('GET', '/me')
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) return null
    throw e
  }
}
