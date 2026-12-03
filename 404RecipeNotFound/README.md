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

The UI is not linked to these helpers yet: sign in, recipes, comments and the profile page still use the localStorage mocks in `src/auth/legacy-api.ts` and `src/services/`.
