# 404RecipeNotFound frontend

## Backend API

In development, `npm run dev` proxies the backend's paths (`/api/v1`, `/guest` and `/recipe`) to `http://localhost:8080`. If yours is somewhere else, set `VITE_API_PROXY_TARGET` in `.env.local`, e.g. `http://localhost:6967` for the one in the backend's `compose.yml`.

Typed helpers for every endpoint live in [`src/auth/api/`](src/auth/api/), one file per endpoint group, each listing the endpoints it covers at the top. They send the signed in user's token, and throw an `ApiError` with the HTTP status on failure:

```ts
import { getRecipe, addRecipeReaction } from '@/auth/api'

const recipe = await getRecipe(recipeUuid)
await addRecipeReaction(recipeUuid, 'like')
```

See [docs/BACKEND_API.md](docs/BACKEND_API.md) for every endpoint, its access rules, and what the backend can't do yet.

The pages reach the API through `src/services/` (recipes, comments, stats) and `src/auth/` (sign in, sign up, sign out and the session). Signing in gives a token that lasts an hour, which is kept in `localStorage` ([`src/auth/token.ts`](src/auth/token.ts)).

## Tests

Unit tests (`npm run test:unit`) and Playwright tests (`npm run test:e2e`) run against an in-memory fake of the backend, [`src/testing/fake-backend.ts`](src/testing/fake-backend.ts), so neither needs Spring running. Unit tests swap it in for `fetch` with `useFakeBackend()`, and every Playwright test gets one through the `backend` fixture in [`e2e/fixtures.ts`](e2e/fixtures.ts), which also seeds a `testuser@example.com` / `Password1` account.
