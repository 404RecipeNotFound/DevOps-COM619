# 404RecipeNotFound frontend

## Backend API

The Spring backend is served under `/recipe/`. In development, `npm run dev` proxies `/recipe/` to `http://localhost:8082` (override with `VITE_API_PROXY_TARGET` in `.env.local`), so API calls and the HttpOnly auth cookie stay same-origin.

Typed helpers for every endpoint live in [`src/auth/api/`](src/auth/api/), one file per endpoint group (`recipes.ts`, `recipe-steps.ts`, `profile.ts`, ...), each listing the endpoints it covers at the top. They send the cookie with `credentials: 'same-origin'`, fetch a CSRF token for every write, and throw an `ApiError` with the HTTP status on failure:

```ts
import { getRecipes, addIngredient } from '@/auth/api'

const recipes = await getRecipes()
const ingredient = await addIngredient({ name: 'Chickpeas' })
```

See [docs/BACKEND_API.md](docs/BACKEND_API.md) for every endpoint, its request and response shapes, and its access rules.

The pages reach the API through `src/services/` (recipes, comments, profile) and `src/auth/` (sign in, sign up, sign out and the session). Who is signed in is only ever known from `GET /recipe/me`, nothing is kept in `localStorage`.

Signup creates the account only. Users then add their first name and surname on the profile page, which recipes and comments need.

The backend has no fields yet for recipe drafts, yield, ingredient quantities, step titles or photo captions. The editor still shows them and they stay on the page after saving, but they are blank after a reload. Comments only come back with the author's profile id, so other people's comments show a stand-in name. Favourites are not saved.

## Tests

Unit tests (`npm run test:unit`) and Playwright tests (`npm run test:e2e`) run against an in-memory fake of the backend, [`src/testing/fake-backend.ts`](src/testing/fake-backend.ts), so neither needs Spring running. Unit tests swap it in for `fetch` with `useFakeBackend()`, and every Playwright test gets one through the `backend` fixture in [`e2e/fixtures.ts`](e2e/fixtures.ts), which also seeds a `testuser` / `Password1` account.
