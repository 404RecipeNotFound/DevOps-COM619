//The frontend's way into the Spring backend under /api/v1. Use the shared instances:
//  import { authApi, policyApi, userApi } from '@/api'
//To add a controller: extend ApiHandler (public) or AuthenticatedApiHandler (JWT on every call) in handlers/,
//put its request and response types in types/, and export an instance here.
//Format and conventions: docs/internal/api_handler_format.md
import { AuthApiHandler } from './handlers/auth-api-handler'
import { PolicyApiHandler } from './handlers/policy-api-handler'
import { UserApiHandler } from './handlers/user-api-handler'

export { ApiError } from './core/api-error'
export {
  API_BASE,
  CSRF_HEADER,
  ApiHandler,
  AuthenticatedApiHandler,
  fetchCsrfToken,
  type HttpMethod,
  type RequestOptions,
} from './core/api-handler'
export { SessionTokenStore, tokenStore, type TokenStore } from './core/token-store'
export { AuthApiHandler, PolicyApiHandler, UserApiHandler }
export type * from './types/auth'
export type * from './types/policy'
export type * from './types/problem-detail'

export const authApi = new AuthApiHandler()
export const policyApi = new PolicyApiHandler()
export const userApi = new UserApiHandler()
