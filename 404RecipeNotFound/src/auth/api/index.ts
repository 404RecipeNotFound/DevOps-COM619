//Everything the frontend can call on the Spring backend, one file per endpoint group.
//Import from here (import { getRecipes } from '@/auth/api') or straight from a file.
//Full endpoint list, access rules and status codes: docs/BACKEND_API.md
export { ApiError, getCsrfToken, type ApiRow } from './client'
export * from './auth' //                signup, login, logout, getMe
export * from './ingredients' //         /recipe/ingredients
export * from './recipes' //             /recipe/recipes
export * from './recipe-ingredients' //  /recipe/recipes/{id}/ingredients
export * from './recipe-steps' //        /recipe/recipes/{id}/steps
export * from './recipe-photos' //       /recipe/recipes/{id}/photos
export * from './recipe-comments' //     /recipe/recipes/{id}/comments
export * from './reactions' //           /recipe/reactions
export * from './recipe-reactions' //    /recipe/recipes/{id}/reactions
export * from './profile' //             /recipe/me/profile
export * from './preference-types' //    /recipe/preference-types
export * from './preference-values' //   /recipe/preference-types/{id}/values
export * from './my-preferences' //      /recipe/me/preferences
