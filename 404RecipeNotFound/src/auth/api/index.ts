//Everything the frontend can call on the Spring backend, one file per endpoint group.
//Import from here (import { getRecipe } from '@/auth/api') or straight from a file.
//Full endpoint list, access rules and status codes: docs/BACKEND_API.md
export { ApiError } from './client'
export * from './auth' //              /api/v1/auth
export * from './account' //           /account
export * from './recipes' //           /guest/tiles and /recipe
export * from './my-recipes' //        /recipe/me/recipes
export * from './recipe-photos' //     /recipe/{uuid}/photos
export * from './recipe-comments' //   /recipe/{uuid}/comments
export * from './recipe-reactions' //  /recipe/{uuid}/reactions
export * from './stats' //             /recipe/me/stats
