//  POST /api/v1/auth/signup   public + CSRF    signUp(details)
//  POST /api/v1/auth/login    public + CSRF    logIn(credentials)   stores the JWT
//  GET  /api/v1/auth/me       JWT              me()
//  GET  /api/v1/auth/csrf     public           (used by ApiHandler for every write)
//The backend has no logout endpoint: a JWT can't be revoked, so logOut() just forgets it.
import { ApiHandler } from '../core/api-handler'
import type { TokenStore } from '../core/token-store'
import type { LogInRequest, LoginResponse, SignUpRequest, UserDetailDto } from '../types/auth'

export class AuthApiHandler extends ApiHandler {
  //tokens is only passed by tests, the app uses the shared store
  constructor(tokens?: TokenStore) {
    super('/auth', tokens)
  }

  //creates the account and returns it, but doesn't sign in. Call logIn next
  signUp(details: SignUpRequest): Promise<UserDetailDto> {
    return this.post<UserDetailDto>('/signup', details)
  }

  //401 for a wrong email or password. The token is stored, so later authenticated calls send it
  async logIn(credentials: LogInRequest): Promise<LoginResponse> {
    this.tokens.clear()
    const response = await this.post<LoginResponse>('/login', credentials)
    this.tokens.set(response.token, response.expiresIn)
    return response
  }

  //the signed in account. Throws 401 straight away when there is no token
  me(): Promise<UserDetailDto> {
    return this.get<UserDetailDto>('/me', { auth: true })
  }

  logOut(): void {
    this.tokens.clear()
  }

  //whether a token is held. It may still be rejected, me() is the real check
  hasToken(): boolean {
    return this.tokens.get() !== null
  }
}
