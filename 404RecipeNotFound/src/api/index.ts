//The frontend's way into the Spring backend under /api/v1. Use the shared instances:
//  import { authApi, recipeApi, commentApi } from '@/api'
//There is one handler per backend @RestController. To add one: extend ApiHandler (public) or
//AuthenticatedApiHandler (JWT on every call) in handlers/, put its request and response types in types/, and
//export an instance here.
//Format and conventions: docs/internal/api_handler_format.md
import { AccountApiHandler } from './handlers/account-api-handler'
import { AuthApiHandler } from './handlers/auth-api-handler'
import { GuestApiHandler } from './handlers/guest-api-handler'
import { PolicyApiHandler } from './handlers/policy-api-handler'
import { RecipeApiHandler } from './handlers/recipe-api-handler'
import { RecipeCommentApiHandler } from './handlers/recipe-comment-api-handler'
import { RecipePhotoApiHandler } from './handlers/recipe-photo-api-handler'
import { RecipeReactionApiHandler } from './handlers/recipe-reaction-api-handler'
import { UserApiHandler } from './handlers/user-api-handler'
import { UserStatsApiHandler } from './handlers/user-stats-api-handler'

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
export { isLastPage } from './types/page'
export {
  AccountApiHandler,
  AuthApiHandler,
  GuestApiHandler,
  PolicyApiHandler,
  RecipeApiHandler,
  RecipeCommentApiHandler,
  RecipePhotoApiHandler,
  RecipeReactionApiHandler,
  UserApiHandler,
  UserStatsApiHandler,
}
export type * from './types/account'
export type * from './types/auth'
export type * from './types/comment'
export type * from './types/page'
export type * from './types/policy'
export type * from './types/problem-detail'
export type * from './types/reaction'
export type * from './types/recipe'
export type * from './types/stats'

export const accountApi = new AccountApiHandler()
export const authApi = new AuthApiHandler()
export const guestApi = new GuestApiHandler()
export const policyApi = new PolicyApiHandler()
export const recipeApi = new RecipeApiHandler()
export const commentApi = new RecipeCommentApiHandler()
export const photoApi = new RecipePhotoApiHandler()
export const reactionApi = new RecipeReactionApiHandler()
export const userApi = new UserApiHandler()
export const statsApi = new UserStatsApiHandler()
