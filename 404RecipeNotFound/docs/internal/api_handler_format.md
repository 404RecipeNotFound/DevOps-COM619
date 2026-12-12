# API Handler Format (Internal)

> **Internal document. Do not share outside the team or publish.** It describes how the frontend talks to the
> COM619-Controller backend, including how auth tokens are handled.

This document covers the frontend's API layer in `src/api/`: its class structure, the request and response format
it uses, the endpoints it covers today, and how to add a new one. It is the reference for anyone adding a call to
the Spring backend.

---

## 1. Scope

Every call to the backend goes through `src/api`. There is one handler for each backend `@RestController`:

| Controller | Handler (shared instance) | Path |
| :--- | :--- | :--- |
| `AuthenticationController` | `AuthApiHandler` (`authApi`) | `/api/v1/auth` |
| `PolicyController` | `PolicyApiHandler` (`policyApi`) | `/api/v1/policies` |
| `GuestController` | `GuestApiHandler` (`guestApi`) | `/api/v1/guest` |
| `RecipeEditorController` | `RecipeApiHandler` (`recipeApi`) | `/api/v1/recipe` |
| `RecipePhotoController` | `RecipePhotoApiHandler` (`photoApi`) | `/api/v1/recipe/{recipeUuid}/photos` |
| `RecipeCommentController` | `RecipeCommentApiHandler` (`commentApi`) | `/api/v1/recipe/{recipeUuid}/comments` |
| `RecipeReactionController` | `RecipeReactionApiHandler` (`reactionApi`) | `/api/v1/recipe/{recipeUuid}/reactions` |
| `UserStatsController` | `UserStatsApiHandler` (`statsApi`) | `/api/v1/recipe/me/stats` |
| `ProfilePictureController` | `UserApiHandler` (`userApi`) | `/api/v1/user` |
| `UserProfileController` (branch 62) | `AccountApiHandler` (`accountApi`) | `/api/v1/account` |

The account profile controller is on a backend pull request that isn't merged into `Develop` yet. Until it is, that
call answers 404. `UserAvatarController` (`/api/v1/account/avatar`) is on `Develop` but has no handler: it writes the
same picture as `ProfilePictureController`, which does more (see section 9).

The old `/recipe/...` helpers in `src/auth/api` were written against an earlier API design and have been
deleted. The endpoints, shapes and rules are listed in [`../BACKEND_API.md`](../BACKEND_API.md).

**There are no profiles or preferences.** The backend keeps the first name, surname and profile picture on the
`users` row.

**Records are identified by uuid only.** The frontend never reads, stores, compares or sends a numeric database id.
The backend's DTOs only expose uuids (`UserDetailDto.uuid`, `authorUuid`, `recipeUuid`, ...) and its path variables
are `UUID`s. In the frontend:

- `AuthUser.id` is the user's uuid. There is no other user id.
- Page models (`Recipe.id`, `RecipeComment.id`, ...) hold the uuid, and routes are `/recipes/:recipeId` with the uuid.
- A saved step or ingredient row keeps its backend uuid (with `saved: true`), so saving sends it back and the row
  keeps its uuid. New rows have a random local id and are sent with `uuid: null`.
- The services check an id is uuid-shaped before calling the API, so a numeric or garbled link shows "not found"
  without sending a request.
- The fake backend generates uuids, never stores numeric ids, and answers 400 to a path parameter that isn't a uuid,
  like Spring.

---

## 2. Folder layout

```
src/api/
├── index.ts                          shared instances and every export
├── core/
│   ├── api-handler.ts                ApiHandler, AuthenticatedApiHandler, fetchCsrfToken, API_BASE
│   ├── api-error.ts                  ApiError
│   └── token-store.ts                TokenStore interface, SessionTokenStore, shared tokenStore
├── handlers/
│   ├── auth-api-handler.ts           AuthApiHandler            -> /api/v1/auth
│   ├── policy-api-handler.ts         PolicyApiHandler          -> /api/v1/policies
│   ├── guest-api-handler.ts          GuestApiHandler           -> /api/v1/guest
│   ├── recipe-api-handler.ts         RecipeApiHandler          -> /api/v1/recipe
│   ├── recipe-photo-api-handler.ts   RecipePhotoApiHandler     -> /api/v1/recipe/{uuid}/photos
│   ├── recipe-comment-api-handler.ts RecipeCommentApiHandler   -> /api/v1/recipe/{uuid}/comments
│   ├── recipe-reaction-api-handler.ts RecipeReactionApiHandler -> /api/v1/recipe/{uuid}/reactions
│   ├── user-stats-api-handler.ts     UserStatsApiHandler       -> /api/v1/recipe/me/stats
│   ├── user-api-handler.ts           UserApiHandler            -> /api/v1/user
│   └── account-api-handler.ts        AccountApiHandler         -> /api/v1/account
├── types/
│   ├── auth.ts                       SignUpRequest, LogInRequest, LoginResponse, UserDetailDto
│   ├── policy.ts                     PolicyName, PolicyDocumentDto
│   ├── recipe.ts                     RecipeDetailDto, RecipeSummaryDto, RecipeTileDto, UpdateRecipeRequest, ...
│   ├── comment.ts                    RecipeCommentDto, CreateRecipeCommentRequest, UpdateRecipeCommentRequest
│   ├── reaction.ts                   RecipeReactionsDto, ReactionKind
│   ├── stats.ts                      UserStatsDto, DailyLikesDto, RecipeStatsDto
│   ├── account.ts                    UpdateUserProfileRequest, UserProfileDto
│   ├── page.ts                       PageDto (a Spring Page), isLastPage()
│   └── problem-detail.ts             ProblemDetail (the backend's error body)
└── __tests__/api-handler.spec.ts
```

The handlers are thin. Turning DTOs into page models (`Recipe`, `RecipeComment`, `UserStats`) happens in
`src/services`. The ingredient catalogue the recipe form picks from is `src/data/ingredients.ts`.

**Rule:** there is one handler per backend `@RestController`. A handler's resource path is that controller's
`@RequestMapping`. Where the mapping has a path variable (`/recipe/{recipeUuid}/comments`), the handler's resource
is the fixed part (`/recipe`) and each method adds the rest.

---

## 3. Class hierarchy

```
ApiHandler (abstract)                      public by default: never sends the JWT unless a call asks for it
├── AuthApiHandler          '/auth'        signUp, logIn, me (auth: true), logOut, hasToken
├── PolicyApiHandler        '/policies'    getPolicy, getPrivacyPolicy, getTermsOfUse
├── GuestApiHandler         '/guest'       getTiles
└── AuthenticatedApiHandler (abstract)     sends the JWT on every call by default
    ├── RecipeApiHandler        '/recipe'            getRecipe, getMyRecipes, createDraft, updateRecipe, deleteRecipe
    ├── RecipePhotoApiHandler   '/recipe'            addPhoto, deletePhoto
    ├── RecipeCommentApiHandler '/recipe'            getComments, addComment, updateComment, deleteComment
    ├── RecipeReactionApiHandler '/recipe'           getReactions, add, remove
    ├── UserStatsApiHandler     '/recipe/me/stats'   getStats
    ├── UserApiHandler          '/user'              getMyProfilePicture, getProfilePicture, setProfilePicture, deleteProfilePicture
    └── AccountApiHandler       '/account'           updateProfile
```

### What the base class provides

| Member | Visibility | Purpose |
| :--- | :--- | :--- |
| `constructor(resource, tokens?)` | protected | `resource` is the controller path, e.g. `'/auth'`. `tokens` is only passed in tests. |
| `get / post / put / patch / delete` | protected | Typed verb helpers, e.g. `this.post<UserDetailDto>('/signup', body)`. |
| `send(method, path, options)` | protected | The request pipeline. Subclasses use the verb helpers rather than calling this directly. |
| `url(path, query)` | protected, overridable | Builds `API_BASE + resource + path` plus the query string. |
| `buildHeaders(...)` | protected, overridable | Adds Accept, Content-Type, CSRF and Authorization headers. |
| `parse(response)` | protected, overridable | Reads the JSON body. A 204 or an empty body resolves to `undefined`. |
| `onError(error, authenticated)` | protected, overridable | Runs before an error is thrown. By default it clears a rejected token. |
| `authenticateByDefault` | protected field | `false` on `ApiHandler`, `true` on `AuthenticatedApiHandler`. |

### Why public and authenticated handlers are separate classes

`JwtAuthFilter` in the backend checks **any** `Authorization: Bearer` header, even on `permitAll()` endpoints. An
expired or tampered token makes it answer **403** on a public endpoint such as `/policies/terms-of-use`. So a
handler must never send the token where it isn't needed. Public handlers extend `ApiHandler`. Handlers where
every endpoint needs a signed in user extend `AuthenticatedApiHandler`. Any single call can override this with
`{ auth: true }` or `{ auth: false }`.

---

## 4. Request format

| Aspect | Format |
| :--- | :--- |
| Base URL | Relative: `/api/v1` + controller path + endpoint path. In development, Vite proxies `/api/` to `VITE_API_PROXY_TARGET` (default `http://localhost:8082`). In production, the reverse proxy must send `/api/` to the controller on the same origin. |
| Credentials | `credentials: 'same-origin'`, so the browser sends the `JSESSIONID` cookie that the CSRF token belongs to. |
| `Accept` | Always `application/json`. |
| Body | JSON in **camelCase**, with `Content-Type: application/json`, only when there is a body. A `FormData` body is sent as `multipart/form-data` and **no** Content-Type is set, so the browser adds the boundary. |
| Query | `options.query`. `undefined` and `null` values are left out. Pagination uses `page` and `size` (zero-based). |
| CSRF | Every `POST`, `PUT`, `PATCH` and `DELETE` first calls `GET /api/v1/auth/csrf` and sends the token as **`X-CSRF-TOKEN`**. This is Spring Security's default `HttpSessionCsrfTokenRepository` header, not `X-XSRF-TOKEN`. |
| Auth | `Authorization: Bearer <jwt>` on authenticated calls only. If there is no token, the call fails with `ApiError(401)` **without** sending a request. |

Example: what `authApi.logIn(...)` sends:

```http
GET  /api/v1/auth/csrf                      -> { "token": "<csrf>" }   (sets JSESSIONID)

POST /api/v1/auth/login
Accept: application/json
Content-Type: application/json
X-CSRF-TOKEN: <csrf>

{ "emailAddress": "alice@example.com", "password": "StrongPass1" }
```

---

## 5. Response format

### Success

- `2xx` with a body is parsed as JSON and returned typed.
- `204`, or an empty body, resolves to `undefined`.
- The backend returns **camelCase** for the `/api/v1` endpoints. Dates are `LocalDateTime` ISO strings with **no
  time zone**, e.g. `"2026-12-12T13:41:24.123"`.

### Errors

Every failure is thrown as an `ApiError`:

```ts
class ApiError extends Error {
  status: number                // HTTP status, or 0 when the server could not be reached
  message: string               // problem.detail, else legacy body.message, else a generic message
  problem: ProblemDetail | null // the raw error body
  get isNetworkError(): boolean // status === 0
}
```

The backend sends **RFC 9457 ProblemDetail** bodies, because `spring.mvc.problemdetails.enabled: true` and
`GlobalExceptionHandler` is in place:

```json
{
  "type": "about:blank",
  "title": "Unauthorized",
  "status": 401,
  "detail": "Bad credentials",
  "instance": "/api/v1/auth/login",
  "Description": "The username or password is incorrect"
}
```

`Description` is only present for security errors, and its values come from `ExceptionConstants`. A
`ResponseStatusException` keeps its status, and its reason becomes `detail`.

| Status | Meaning on these endpoints | What the frontend does |
| :--- | :--- | :--- |
| 0 | Network or proxy failure (e.g. the Cloudflare tunnel is down) | Shows "Could not reach the server..." |
| 400 | Validation, e.g. policies not agreed to, or "A published recipe needs a yield" | Shows `detail` |
| 401 | Wrong credentials, or no token for an authenticated call | Sign in shows "Email or password is incorrect." and the token is cleared |
| 403 | Bad CSRF token, anonymous call to a protected endpoint, an expired or bad JWT, someone else's draft or private recipe, or not the author | Clears the token **only** when the reason mentions the JWT. A recipe shows "not found", a save shows "You can only edit recipes you own." |
| 404 | Not found, or a policy that isn't published (its master file is empty) | Policy page shows "hasn't been published yet" |
| 409 | Over a limit: 10 photos a recipe, 3 pinned comments | Shows `detail` |
| 413 | Upload over 5MB | Asks for a smaller image |
| 500 | Anything unhandled, **including a duplicate email on sign up** (see section 9) | Shows a generic message |

---

## 6. Token handling

- `POST /auth/login` returns `{ token, expiresIn }`, where `expiresIn` is in milliseconds (`APP_JWT_EXPIRATION`,
  default 1 hour). `AuthApiHandler.logIn` stores both in the `TokenStore`.
- `SessionTokenStore` keeps `{ token, expiresAt }` in **sessionStorage** under the key `recipe.auth.token`, with an
  in-memory copy. The token survives a page reload but is removed when the tab closes. Nothing goes into
  `localStorage` or a cookie. If storage throws (e.g. private mode), the token is kept in memory only.
- `get()` returns `null` once `expiresAt` has passed, so an expired token is never sent.
- **Sign out is client side only.** The backend has no logout endpoint and a JWT can't be revoked, so a token
  copied out of the browser stays valid until it expires.
- Who the token belongs to is only ever known from `GET /auth/me`. `src/auth/session.ts` keeps the user in memory
  and checks again on page load (`restoreSession`).

---

## 7. Endpoints implemented

### `AuthApiHandler` (`authApi`), `/api/v1/auth`

| Method | Path | Access | Handler method | Request | Response |
| :--- | :--- | :--- | :--- | :--- | :--- |
| GET | `/csrf` | public | used internally by `fetchCsrfToken()` | none | `{ token: string }` |
| POST | `/signup` | public + CSRF | `signUp(SignUpRequest)` | see below | `UserDetailDto` |
| POST | `/login` | public + CSRF | `logIn(LogInRequest)` | `{ emailAddress, password }` | `LoginResponse` (token is stored) |
| GET | `/me` | JWT | `me()` | none | `UserDetailDto` |
| none | none | none | `logOut()` / `hasToken()` | none | client-side only |

```ts
interface SignUpRequest {
  emailAddress: string
  password: string
  firstName?: string            // optional, blank is stored as null. The sign-up form doesn't send it
  surname?: string              // optional. The sign-up form doesn't send it
  agreedToPrivacyPolicy: boolean  // must be true, else 400
  agreedToTermsOfService: boolean // must be true, else 400
}

interface UserDetailDto {       // never the numeric id, password hash or picture bytes
  uuid: string                  // becomes AuthUser.id
  email: string                 // also used as AuthUser.username
  firstName: string | null
  surname: string | null
  privacyPolicyAcceptedAt: string | null
  termsOfServiceAcceptedAt: string | null
  createdAt: string
}
```

**There are no usernames.** Accounts are identified by email address, and the sign-in and sign-up forms ask for
email. The sign-up form only asks for email, password and the policy agreement: it never sends `firstName` or
`surname`, and users add their name on the account page. Sign up doesn't sign the user in, so `executeRegister`
calls `logIn` straight after it.

### `PolicyApiHandler` (`policyApi`), `/api/v1/policies`

| Method | Path | Access | Handler method | Response |
| :--- | :--- | :--- | :--- | :--- |
| GET | `/privacy-policy` | public | `getPrivacyPolicy()` / `getPolicy('privacy-policy')` | `PolicyDocumentDto` |
| GET | `/terms-of-use` | public | `getTermsOfUse()` / `getPolicy('terms-of-use')` | `PolicyDocumentDto` |
| GET | `/illegal-content-risk-assessment` | public | `getPolicy('illegal-content-risk-assessment')` | `PolicyDocumentDto` |
| GET | `/childrens-access-assessment` | public | `getPolicy('childrens-access-assessment')` | `PolicyDocumentDto` |
| GET | `/childrens-risk-assessment` | public | `getPolicy('childrens-risk-assessment')` | `PolicyDocumentDto` |

The three Online Safety Act assessments answer 404 until the team publishes them, and have no page yet.

```ts
interface PolicyDocumentDto { name: PolicyName; content: string /* Markdown */ }
```

#### How the policy pages render it

`views/PrivacyPolicy.vue` and `views/TermsOfUse.vue` → `components/policies/policy-page.vue` →
`composables/use-policy.ts` → `utils/markdown/render-markdown.ts` (markdown-it) → `components/text/markdown-content.vue`.

- The document's leading `# Heading` becomes the page title. Everything after it is the body.
- **markdown-it** renders the Markdown to HTML, which `markdown-content.vue` shows with `v-html`. That is safe only
  because markdown-it runs with `html: false` (raw HTML is escaped) and its default `validateLink` (drops
  `javascript:`, `vbscript:`, `file:` and most `data:` links). **Don't turn `html` on, or pass anything other than
  `renderMarkdown` output to that component, without adding a sanitiser such as DOMPurify.**
- External `http(s)` links open in a new tab with `rel="noopener noreferrer"`.
- Full CommonMark plus GFM tables and strikethrough are supported, including nested lists.
- markdown-it is loaded with a dynamic `import()` when a policy page opens, so it isn't in the main bundle.

---

### Recipe handlers

`recipeApi`, `photoApi`, `commentApi`, `reactionApi`, `statsApi` and `guestApi` follow the controllers exactly.
Their paths, bodies and the backend's validation rules are in [`../BACKEND_API.md`](../BACKEND_API.md). How
the services use them:

- **Loading a recipe** is one `GET /recipe/{uuid}`, which includes ingredients, photos and steps. A 403 (someone
  else's draft or private recipe) is shown as "not found".
- **Saving a new recipe** is `POST /recipe` (an empty draft, to get a uuid), then `PUT /recipe/{uuid}` with the whole
  editor state, then the photo uploads. If anything after the `POST` fails, a `PartialSaveError` carries the saved
  draft so the next save updates it rather than creating another.
- **Saving an existing recipe** is one `PUT`, then any photo changes. Photos can only be added to the end, so
  `savePhotos` keeps the photos that are already in the right place, deletes the rest, and uploads everything after
  that point in order.
- **Ingredients** must be picked from `src/data/ingredients.ts`, a copy of the backend's seed data. The backend
  answers 400 "Unknown ingredient" to anything else.
- **My recipes** pages through `GET /recipe/me` until `isLastPage()`. **The home feed** pages through
  `GET /guest/tiles` the same way. For a signed-in viewer, each tile then gets its reactions and comment count.
- **Comments** come back as top-level comments with nested replies. The composable sorts them pinned first, then
  newest first, with replies oldest first. Authors' pictures are fetched once per author per session.
- **Stats** send `days` and the browser's IANA time zone.

### `UserApiHandler` (`userApi`), `/api/v1/user`

| Method | Path | Access | Handler method | Request | Response |
| :--- | :--- | :--- | :--- | :--- | :--- |
| GET | `/me/profile-picture` | JWT | `getMyProfilePicture()` | none | `image/png` Blob, `null` on 404 |
| GET | `/{userUuid}/profile-picture` | JWT | `getProfilePicture(uuid)` | none | `image/png` Blob, `null` on 404 |
| PUT | `/me/profile-picture` | JWT + CSRF | `setProfilePicture(file)` | multipart, part `picture` | 204 |
| DELETE | `/me/profile-picture` | JWT + CSRF | `deleteProfilePicture()` | none | 204 |

- The backend accepts **PNG or JPEG** (JPEG is converted to PNG), up to 4096px per side and 5MB. It checks the
  bytes, not the file name or type, and anything else is a 400.
- `/auth/me` doesn't include the picture, so the session fetches `getMyProfilePicture()` alongside it and turns the
  Blob into a data URL (`AuthUser.avatarUrl`). A missing or failed picture just means the default avatar.
- Binary requests use `responseType: 'blob'`, which sends `Accept: */*`. Spring answers 406 if Accept doesn't cover
  `image/png`.
- Pictures need a JWT, so they can't be used as a plain `<img src>`.

### `AccountApiHandler` (`accountApi`), `/api/v1/account` (branch 62)

| Method | Path | Access | Handler method | Request | Response |
| :--- | :--- | :--- | :--- | :--- | :--- |
| PUT | `/profile` | JWT + CSRF | `updateProfile({ firstName, surname })` | JSON | `UserProfileDto` |

Both names are required, so the account page asks for both together. After saving, the session is refreshed from
`/auth/me`.

---

## 8. Adding a handler

1. Find the controller, its `@RequestMapping`, and whether `SecurityConfig` permits it.
2. Add the request and response types to `src/api/types/<resource>.ts`. Copy the Java DTO and request names
   exactly: they are camelCase records.
3. Add `src/api/handlers/<resource>-api-handler.ts`:

   ```ts
   import { AuthenticatedApiHandler } from '../core/api-handler'
   import type { TokenStore } from '../core/token-store'
   import type { RecipeDetailDto, UpdateRecipeRequest } from '../types/recipe'

   //  GET   /api/v1/recipe/{uuid}   JWT   getRecipe(uuid)
   //  PUT   /api/v1/recipe/{uuid}   JWT   updateRecipe(uuid, changes)
   export class RecipeApiHandler extends AuthenticatedApiHandler {
     constructor(tokens?: TokenStore) {
       super('/recipe', tokens)
     }

     getRecipe(uuid: string) {
       return this.get<RecipeDetailDto>(`/${uuid}`)
     }

     updateRecipe(uuid: string, changes: UpdateRecipeRequest) {
       return this.put<RecipeDetailDto>(`/${uuid}`, changes)
     }
   }
   ```

4. Export an instance from `src/api/index.ts` (`export const recipeApi = new RecipeApiHandler()`) and its types.
5. Add the routes to `src/testing/fake-backend.ts` in `routeApiV1`, using the real shapes, the `problem(...)`
   error bodies and the Bearer and CSRF checks. Then cover the handler in `src/api/__tests__`.

Conventions:
- Use path variables that are **UUIDs**, never database ids (from the controller's
  `endpoint_naming_api_standards.md`).
- A handler method is a thin typed wrapper. Mapping to view models goes in `src/services` or a composable.
- Never call `fetch` directly for `/api/v1`. Go through a handler so CSRF, auth and errors stay consistent.
- To change behaviour for one controller (e.g. retry, a different error mapping), override the matching protected
  hook in that handler. Don't add flags to the base class.

---

## 9. Known backend gaps

| Gap | Effect on the frontend | Suggested backend fix |
| :--- | :--- | :--- |
| No endpoint to list ingredients | The catalogue is copied into `src/data/ingredients.ts` and has to be kept in step with `ingredients.csv` by hand | `GET /api/v1/ingredients` |
| No endpoint to reorder photos | Moving a photo re-uploads it and everything after it. Each upload is re-encoded, so JPEGs lose a little quality | `PUT /recipe/{uuid}/photos/order` taking the photo uuids in order |
| A duplicate email on sign up returns **500** | The UI can't say "email taken" | Check `existsByEmail` and throw `409 CONFLICT`. The frontend already maps 409 |
| No password or email validation on `/auth/signup` | The rules are only checked in the browser | Bean validation (`@Valid`) on `UsersRequestModel` |
| No logout or token revocation on `Develop` | Signing out only forgets the token | A deny-list of revoked tokens |
| Pinning a comment updates `lastModified` | A pinned comment shows as "edited" | Only update `lastModified` when the text changes |
| Name changes (branch 62) aren't merged | `PUT /account/profile` is 404 against `Develop` | Merge the PR (it is up to date with `Develop`) |
| `/account/avatar` and `/user/me/profile-picture` both write the picture | `/account/avatar` keeps uploads as they are: no metadata stripping (GPS in phone photos), no PNG conversion, no pixel limit. `/user/...` then serves those bytes as `image/png`. The frontend only uses `/user/...` | Drop `/account/avatar`, or route it through `ProfilePicturePolicy.toPng` |
| CORS allows only `http://localhost:8005` with `GET, POST` | Fine while the frontend and API share an origin | Add `PUT/PATCH/DELETE` and `X-CSRF-TOKEN` if that changes |

---

## 10. Testing

- `src/api/__tests__/api-handler.spec.ts`: URLs, headers, CSRF, Bearer only where needed, ProblemDetail parsing,
  token clearing, network errors, the multipart picture upload, the Blob picture download, `SessionTokenStore` expiry.
- `src/testing/fake-backend.ts` serves every `/api/v1` endpoint above with the real paths, DTO shapes and validation
  rules (`RecipePolicy`, the comment and photo limits), ProblemDetail errors, `fake-jwt.<username>` tokens and
  `X-CSRF-TOKEN`. Seed it with `addAccount`, `addRecipe` (ingredients by catalogue name), `addComment`,
  `addReaction` and `addPhoto`. `useFakeBackend()` makes `backend.signIn(username)` also put that account's token
  in the app's token store. Account uuids come from `userUuid(username)`, so `testUser()` matches the fake's `chef`
  account.
- The composable tests (`use-recipe-drafts`, `use-recipe-editing`, `use-comments`, `use-my-stats`) and page tests
  run the real services against the fake backend.
- The Playwright fixture (`e2e/fixtures.ts`) routes `/api/` to the fake backend. `signIn(page, 'name')` signs in as
  `name@example.com`.
