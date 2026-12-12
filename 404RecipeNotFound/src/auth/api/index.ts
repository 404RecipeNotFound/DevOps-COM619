//Everything the frontend can call on the Spring backend, one file per endpoint group.
//Import from here (import { getRecipes } from '@/auth/api') or straight from a file.
//Sign in, sign up, the current user and the profile picture moved to the /api/v1 handlers in src/api.
//Profiles and preferences were dropped: the backend keeps names and the picture on the user itself.
//Full endpoint list, access rules and status codes: docs/BACKEND_API.md
export { ApiError, getCsrfToken, type ApiRow } from './client'
export * from './ingredients' //         /recipe/ingredients
export * from './recipes' //             /recipe/recipes
export * from './recipe-ingredients' //  /recipe/recipes/{id}/ingredients
export * from './recipe-steps' //        /recipe/recipes/{id}/steps
export * from './recipe-photos' //       /recipe/recipes/{id}/photos
export * from './recipe-comments' //     /recipe/recipes/{id}/comments
export * from './reactions' //           /recipe/reactions
export * from './recipe-reactions' //    /recipe/recipes/{id}/reactions
