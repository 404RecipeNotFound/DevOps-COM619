# API Handler Format (Internal)

> **Internal document. Do not share outside the team or publish.** It describes how the frontend talks to the
> COM619-Controller backend, including how auth tokens are handled.

This document covers the frontend's API layer in `src/api/`: its class structure, the request and response format
it uses, the endpoints it covers today, and how to add a new one. It is the reference for anyone adding a call to
the Spring backend.

---

## 1. Scope

| Covered by `src/api` (the real controller, `/api/v1`) | Still on the older helpers in `src/auth/api` (`/recipe/...`) |
| :--- | :--- |
| Sign up, sign in, current user, CSRF | Recipes, ingredients, steps, photos, comments, reactions |
| Privacy Policy and Terms of Use | |
| Profile picture (upload) | |

**There are no profiles or preferences.** The backend keeps the first name, surname and profile picture on the
`users` row. The old `/recipe/me/profile` and preferences helpers, the "create your profile" step and every
"set up your profile first" check have been removed.

**Records are identified by uuid only.** The frontend never reads, stores, compares or sends a numeric database id.
The backend's DTOs only expose uuids (`UserDetailDto.uuid`, `authorUuid`, `recipeUuid`, ...) and its path variables
are `UUID`s. In the frontend:

- `AuthUser.id` is the user's uuid. There is no other user id.
- Every API row type has `uuid` and no `id`, and foreign keys are `*_uuid` (`author_uuid`, `recipe_uuid`,
  `ingredient_uuid`, `user_uuid`, `reaction_uuid`). Bodies send `ingredientUuid` / `reactionUuid`.
- Page models (`Recipe.id`, `RecipeComment.id`, ...) hold the uuid, and routes are `/recipes/:recipeId` with the uuid.
- The services check an id is uuid-shaped before calling the API, so a numeric or garbled link shows "not found"
  without sending a request.
- The fake backend generates uuids, never stores numeric ids, and answers 400 to a path parameter that isn't a uuid,
  like Spring.

The `/recipe/...` helpers were written against an earlier API design. **Those endpoints do not exist on the
current controller.** They should be moved to `src/api` handlers one controller at a time (see section 8). Both
layers throw the same `ApiError` class, so callers don't need to know which one they are using.

---

## 2. Folder layout

```
src/api/
├── index.ts                      shared instances (authApi, policyApi) and every export
├── core/
│   ├── api-handler.ts            ApiHandler, AuthenticatedApiHandler, fetchCsrfToken, API_BASE
│   ├── api-error.ts              ApiError
│   └── token-store.ts            TokenStore interface, SessionTokenStore, shared tokenStore
├── handlers/
│   ├── auth-api-handler.ts       AuthApiHandler     -> /api/v1/auth
│   ├── policy-api-handler.ts     PolicyApiHandler   -> /api/v1/policies
│   └── user-api-handler.ts       UserApiHandler     -> /api/v1/user
├── types/
│   ├── auth.ts                   SignUpRequest, LogInRequest, LoginResponse, UserDetailDto
│   ├── policy.ts                 PolicyName, PolicyDocumentDto
│   └── problem-detail.ts         ProblemDetail (the backend's error body)
└── __tests__/api-handler.spec.ts
```

**Rule:** there is one handler per backend `@RestController`. A handler's resource path is the same as that
controller's `@RequestMapping`.

---

## 3. Class hierarchy

```
ApiHandler (abstract)                  public by default: never sends the JWT unless a call asks for it
├── AuthApiHandler          '/auth'    signUp, logIn, me (auth: true), logOut, hasToken
├── PolicyApiHandler        '/policies' getPolicy, getPrivacyPolicy, getTermsOfUse
└── AuthenticatedApiHandler (abstract) sends the JWT on every call by default
    ├── UserApiHandler      '/user'     setProfilePicture, deleteProfilePicture
    └── (future) RecipeApiHandler, CommentApiHandler, ...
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
| 400 | Validation, e.g. policies not agreed to | Shows `detail` |
| 401 | Wrong credentials, or no token for an authenticated call | Sign in shows "Email or password is incorrect." and the token is cleared |
| 403 | Bad CSRF token, anonymous call to a protected endpoint, or an expired or bad JWT | Clears the token **only** when the reason mentions the JWT |
| 404 | Policy not published (its master file is empty) | Policy page shows "hasn't been published yet" |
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

```ts
interface PolicyDocumentDto { name: 'privacy-policy' | 'terms-of-use'; content: string /* Markdown */ }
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

### `UserApiHandler` (`userApi`), `/api/v1/user`

| Method | Path | Access | Handler method | Request | Response |
| :--- | :--- | :--- | :--- | :--- | :--- |
| GET | `/me/profile-picture` | JWT | `getMyProfilePicture()` | none | `image/png` Blob, `null` on 404 |
| PUT | `/me/profile-picture` | JWT + CSRF | `setProfilePicture(file)` | multipart, part `picture` | 204 |
| DELETE | `/me/profile-picture` | JWT + CSRF | `deleteProfilePicture()` | none | 204 |

- The backend accepts **PNG or JPEG** (JPEG is converted to PNG), up to 4096px per side and 5MB (`spring.servlet.multipart.max-file-size`). It checks the bytes, not the file name or type, and anything else is a 400.
- `/auth/me` doesn't include the picture, so the session fetches `getMyProfilePicture()` alongside it and turns the
  Blob into a data URL (`AuthUser.avatarUrl`). A missing or failed picture just means the default avatar.
- Binary requests use `responseType: 'blob'`, which sends `Accept: */*`. Spring answers 406 if Accept doesn't cover
  `image/png`.
- The account page only allows JPG/PNG under 2MB before uploading, then refreshes the session to show the new picture.
- `GET /{userUuid}/profile-picture` (another user's picture) isn't wrapped yet. It needs a JWT, so it can't be used
  as a plain `<img src>`.
- **There is no endpoint for names.** The account page shows the name read-only. Name editing should come back once the controller has something like `PUT /api/v1/user/me`.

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
| A duplicate email on sign up hits the unique constraint and returns **500** | The UI can't say "email taken". It shows a generic message suggesting sign in. | Check `existsByEmail` and throw `409 CONFLICT`. The frontend already maps 409. |
| No password or email validation on `/auth/signup` | The rules (8–25 characters, upper, lower, digit) are only checked client side | Add bean validation (`@Valid`) on `UsersRequestModel` |
| No logout or token revocation on `Develop` | Sign out only forgets the token | `POST /auth/logout` is on `task/code-cleanup` but only clears the request's security context, so the JWT stays valid. A deny-list would be needed for real revocation. |
| CORS allows only `http://localhost:8005` with `GET, POST` | Fine while the frontend and API share an origin | Keep the reverse proxy same-origin. Add `PUT/PATCH/DELETE` and `X-CSRF-TOKEN` if that changes. |
| Privacy Policy §7 "Login tokens, cookies, and analytics" is empty | It should describe the JWT in sessionStorage and the `JSESSIONID` CSRF cookie | Policy text update |
| No endpoint for changing names | The account page shows the name read-only | Add `PUT /api/v1/user/me` taking `firstName` and `surname` |
| `/recipe/...` endpoints used by `src/auth/api` don't exist | Recipes, comments and likes don't work against the live backend | Migrate them to handlers as the controllers are built |

---

## 10. Testing

- `src/api/__tests__/api-handler.spec.ts`: URLs, headers, CSRF, Bearer only where needed, ProblemDetail
  parsing, token clearing, network errors, the multipart picture upload, the Blob picture download, `SessionTokenStore`
  expiry.
- `use-recipe-drafts.spec.ts` checks that a numeric recipe id is never sent and that everything read back is a uuid.
- `src/utils/markdown/__tests__/render-markdown.spec.ts`: title extraction, tables, external links, and that raw HTML
  and unsafe links are neutralised.
- `src/testing/fake-backend.ts` serves `/api/v1/auth/*`, `/api/v1/policies/*` and `/api/v1/user/me/profile-picture` with the real shapes (email
  login, `fake-jwt.<username>` tokens, `X-CSRF-TOKEN`, ProblemDetail errors). `useFakeBackend()` makes
  `backend.signIn(username)` also put that account's token in the app's token store. Account uuids come from
  `userUuid(username)`, so `testUser()` matches the fake's `chef` account.
- The Playwright fixture (`e2e/fixtures.ts`) routes both `/api/` and `/recipe/` to the fake backend. `signIn(page,
  'name')` signs in as `name@example.com`.
