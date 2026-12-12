# 404RecipeNotFound frontend

## Backend API

The Spring backend (COM619-Controller) is served under `/api/v1/`. In development, `npm run dev` proxies `/api/` to `http://localhost:8082` (override with `VITE_API_PROXY_TARGET` in `.env.local`), so API calls stay same-origin.

There is one typed handler for each backend controller in [`src/api/`](src/api/). Use the shared instances:

```ts
import { recipeApi, commentApi } from '@/api'

const recipe = await recipeApi.getRecipe(uuid)
const comments = await commentApi.getComments(uuid)
```

The handlers fetch a CSRF token for every write, send the sign in token only where it's needed, and throw an `ApiError` with the HTTP status on failure. See [docs/BACKEND_API.md](docs/BACKEND_API.md) for every endpoint, its request and response shapes and its rules, and [docs/internal/api_handler_format.md](docs/internal/api_handler_format.md) for how the handlers work.

The pages reach the API through `src/services/` (recipes, comments, stats, the account page) and `src/auth/` (sign in, sign up, sign out and the session). The sign in token is kept in `sessionStorage`, and who it belongs to is only ever known from `GET /api/v1/auth/me`. Nothing is kept in `localStorage`.

Sign up asks only for an email address and password. There are no separate profiles: names and the profile picture belong to the user, and both can be changed on the account page.

Ingredients can only be picked from the backend's catalogue, copied into [`src/data/ingredients.ts`](src/data/ingredients.ts), because the backend has no endpoint to list them. Step titles and photo captions aren't stored by the backend: they stay on the page after saving but are blank after a reload.

Changing your name uses `PUT /api/v1/account/profile`, from backend branch `62-update-user-information`, which isn't merged into the backend's `Develop` yet.

## Tests

Unit tests (`npm run test:unit`) and Playwright tests (`npm run test:e2e`) run against an in-memory fake of the backend, [`src/testing/fake-backend.ts`](src/testing/fake-backend.ts), so neither needs Spring running. Unit tests swap it in for `fetch` with `useFakeBackend()`, and every Playwright test gets one through the `backend` fixture in [`e2e/fixtures.ts`](e2e/fixtures.ts), which also seeds a `testuser` / `Password1` account.
