# Frontend authentication

Authentication uses the Spring API's HttpOnly JWT cookie. The browser stores and sends the cookie; frontend code does not read or persist the JWT. The auth client checks `GET /recipe/me` when navigating to establish whether a cookie-backed session exists.

For local development, start the controller on port `8082` and run `npm run dev`. Vite proxies `/recipe/*` to `http://localhost:8082`, so requests and cookies remain same-origin from the browser. Override the proxy target with `VITE_API_PROXY_TARGET` if needed. Do not set `VITE_API_URL` to a separate localhost origin unless the API is configured for credentialed CORS.

For plain-HTTP local testing, set the controller's `APP_JWT_COOKIE_SECURE=false`; keep it `true` behind HTTPS in deployment.

The UI-only mock can be enabled explicitly with `VITE_USE_MOCK_AUTH=true`; it is not the real backend flow. Signup collects a username, email address, and password. Users sign in with their username and password. The API returns both username and email for session restoration.

The client gets a CSRF token before signup, login, and logout, then sends it in `X-XSRF-TOKEN`. Signup automatically follows a successful account creation with login. On reload, the router checks `/recipe/me`; protected routes are allowed only after the backend recognizes the cookie. Logout calls `POST /recipe/logout` to expire the HttpOnly cookie.

## Recipe data requests

Import the typed request helpers from `@/auth/api`. GET helpers load public catalogs/recipes; all writes (`POST`, `PUT`, and `DELETE`) obtain a CSRF token and send the cookie-authenticated request automatically. See the [complete backend API reference](docs/BACKEND_API.md) for all endpoints, request/response shapes, and access rules:

```ts
import { getRecipes, getIngredients, addRecipe, addIngredient } from '@/auth/api'

const recipes = await getRecipes()
const ingredients = await getIngredients()
const ingredient = await addIngredient({ name: 'Chickpeas' })
```

Creating a recipe or a profile-scoped record requires the signed-in user to first create their profile with `createMyProfile({ firstName, surname })`. The signup form stays simple; the profile setup can happen afterward.