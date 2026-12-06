# Backend API reference for the frontend

This document lists the HTTP endpoints currently implemented by the Spring backend and the frontend helpers that call them. Requests use the `/recipe` base path.

## Request setup

In local development, Vite proxies `/recipe/*` to the backend on port `8082`. Use relative URLs so the browser treats the calls as same-origin.

- Use `credentials: "same-origin"` on requests. The browser sends the `AUTH_TOKEN` cookie automatically; frontend code must not read or store the JWT.
- Every `POST` requires a CSRF token. Call `GET /recipe/csrf`, then pass the returned token in the `X-XSRF-TOKEN` header. The API helpers in [`src/auth/api/`](../src/auth/api/) (one file per endpoint group) do this for authentication and data POSTs.
- Send JSON with `Content-Type: application/json`, except that image bytes are represented as Base64 strings inside JSON.
- Public `GET` endpoints do not require a login. Authenticated requests may still include the cookie.
- Do not add a Bearer token or manually construct the `Cookie` header.

Generic raw-fetch pattern for a write:

```ts
const csrfResponse = await fetch('/recipe/csrf', { credentials: 'same-origin' })
if (!csrfResponse.ok) throw new Error('Could not get CSRF token')
const { token } = await csrfResponse.json()

const response = await fetch('/recipe/ingredients', {
  method: 'POST',
  credentials: 'same-origin',
  headers: {
    'Content-Type': 'application/json',
    'X-XSRF-TOKEN': token,
  },
  body: JSON.stringify({ name: 'Chickpeas' }),
})
if (!response.ok) throw new Error(`Request failed (${response.status})`)
const ingredient = await response.json()
```

## Authentication and account endpoints

| Method and path       | Access        | Purpose                                                            |
| --------------------- | ------------- | ------------------------------------------------------------------ |
| `GET /recipe/csrf`    | Public        | Get the CSRF token and set the `XSRF-TOKEN` cookie.                |
| `POST /recipe/signup` | Public + CSRF | Create an account. Does not sign in automatically.                 |
| `POST /recipe/login`  | Public + CSRF | Verify username/password and set the HttpOnly `AUTH_TOKEN` cookie. |
| `POST /recipe/logout` | Public + CSRF | Expire the auth cookie.                                            |
| `GET /recipe/me`      | Authenticated | Check the current login and return account details.                |

### Signup

```http
POST /recipe/signup
Content-Type: application/json
X-XSRF-TOKEN: <csrf-token>
```

```json
{
  "username": "alice",
  "emailAddress": "alice@example.com",
  "password": "StrongPass1"
}
```

Password requirements: 8–25 characters, containing uppercase, lowercase, and a number.

| Status | Meaning                                       |
| ------ | --------------------------------------------- |
| `200`  | Account created; call login next.             |
| `400`  | Missing/invalid username, email, or password. |
| `409`  | Username or email is already in use.          |

### Login

```http
POST /recipe/login
Content-Type: application/json
X-XSRF-TOKEN: <csrf-token>
```

```json
{
  "username": "alice",
  "password": "StrongPass1"
}
```

Success is `204 No Content`; the JWT is set as an HttpOnly cookie and is not in the response body. Invalid credentials return `401`; missing fields return `400`.

### Current account and logout

`GET /recipe/me` returns:

```json
{
  "username": "alice",
  "email": "alice@example.com",
  "profileId": null
}
```

`profileId` is `null` until the account has created its profile. An absent/expired login returns `401`.

Call `POST /recipe/logout` with the CSRF header to expire the auth cookie. Success is `204 No Content`.

## Ingredients

| Method and path                             | Access               | Purpose                                    |
| ------------------------------------------- | -------------------- | ------------------------------------------ |
| `GET /recipe/ingredients`                   | Public               | List ingredients, alphabetically.          |
| `POST /recipe/ingredients`                  | Authenticated + CSRF | Add an ingredient.                         |
| `PUT /recipe/ingredients/{ingredientId}`    | Authenticated + CSRF | Replace an ingredient’s editable fields.   |
| `DELETE /recipe/ingredients/{ingredientId}` | Authenticated + CSRF | Delete an ingredient not used by a recipe. |

POST body:

```json
{
  "name": "Chickpeas",
  "description": "A cooked legume"
}
```

`name` is required (up to 200 characters); `description` is optional (up to 10,000). Success is `201 Created` with the created record:

```json
{
  "id": 1,
  "uuid": "generated-uuid",
  "name": "Chickpeas",
  "description": "A cooked legume"
}
```

Frontend helpers: `getIngredients()`, `addIngredient({ name, description? })`, `updateIngredient(ingredientId, { name, description? })`, `deleteIngredient(ingredientId)`.

PUT accepts the same body as POST and returns the updated ingredient. DELETE returns `204 No Content`; if the ingredient is linked to a recipe, the database relationship prevents deletion and the API returns `409`.

## Recipes

| Method and path                     | Access                                                | Purpose                                                                             |
| ----------------------------------- | ----------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `GET /recipe/recipes`               | Public                                                | List public recipes; signed-in users also see their own private recipes.            |
| `GET /recipe/recipes/{recipeId}`    | Public for public recipes; author for private recipes | Fetch one recipe.                                                                   |
| `POST /recipe/recipes`              | Authenticated + CSRF + profile required               | Create a recipe for the signed-in user.                                             |
| `PUT /recipe/recipes/{recipeId}`    | Recipe author + profile + CSRF                        | Replace the recipe’s editable fields.                                               |
| `DELETE /recipe/recipes/{recipeId}` | Recipe author + profile + CSRF                        | Delete the recipe and its steps, photos, comments, reactions, and ingredient links. |

POST body:

```json
{
  "title": "Chickpea salad",
  "description": "A quick lunch.",
  "timeToCook": 10,
  "preparationTime": 15,
  "isPublic": true
}
```

`title` is required (up to 500 characters); `description` is optional (up to 50,000); time values are optional non-negative numbers; `isPublic` defaults to `true`. The backend supplies `created_by_profile_id` from the authenticated account; do not send an owner ID.

Responses include `id`, `uuid`, `created_by_profile_id`, `title`, `description`, `time_to_cook`, `preparation_time`, `is_public`, and `created_at`. Returned database fields use `snake_case`.

`POST /recipe/recipes` returns `409` until the user has created a profile. A private or nonexistent recipe returns `404` to callers who are not its author.

Frontend helpers: `getRecipes()`, `getRecipe(recipeId)`, `addRecipe(...)`, `updateRecipe(recipeId, ...)`, `deleteRecipe(recipeId)`.

PUT uses the same JSON shape as creation and returns the updated recipe. Omitted optional fields are cleared (`null`) or restored to the default (`isPublic: true`). DELETE returns `204 No Content`.

## Recipe ingredients

| Method and path                                                | Access                                                  | Purpose                                    |
| -------------------------------------------------------------- | ------------------------------------------------------- | ------------------------------------------ |
| `GET /recipe/recipes/{recipeId}/ingredients`                   | Public for a public recipe; author for a private recipe | List the recipe’s ingredients.             |
| `POST /recipe/recipes/{recipeId}/ingredients`                  | Recipe author + profile + CSRF                          | Link an existing ingredient to the recipe. |
| `DELETE /recipe/recipes/{recipeId}/ingredients/{ingredientId}` | Recipe author + profile + CSRF                          | Unlink an ingredient from the recipe.      |

POST body:

```json
{ "ingredientId": 1 }
```

The read response contains the join row `id`/`uuid` plus `ingredient_id`, `ingredient_uuid`, `name`, and `description`. The write response contains `id`, `uuid`, `recipe_id`, and `ingredient_id`. Duplicate links return `409`.

Frontend helpers: `getRecipeIngredients(recipeId)`, `addRecipeIngredient(recipeId, ingredientId)`, `deleteRecipeIngredient(recipeId, ingredientId)`.

DELETE returns `204 No Content`. To change a recipe’s ingredient, delete the existing link and POST the new ingredient link.

## Recipe steps

| Method and path                                    | Access                                                  | Purpose                                 |
| -------------------------------------------------- | ------------------------------------------------------- | --------------------------------------- |
| `GET /recipe/recipes/{recipeId}/steps`             | Public for a public recipe; author for a private recipe | List steps in `order_id` order.         |
| `POST /recipe/recipes/{recipeId}/steps`            | Recipe author + profile + CSRF                          | Add a step.                             |
| `PUT /recipe/recipes/{recipeId}/steps/{stepId}`    | Recipe author + profile + CSRF                          | Replace the step instruction and order. |
| `DELETE /recipe/recipes/{recipeId}/steps/{stepId}` | Recipe author + profile + CSRF                          | Delete a step.                          |

POST body:

```json
{ "instruction": "Mix the ingredients.", "orderId": 1 }
```

Both fields are required; `instruction` allows up to 20,000 characters and `orderId` must be a positive integer. A repeated order for the same recipe returns `409`.

Frontend helpers: `getRecipeSteps(recipeId)`, `addRecipeStep(recipeId, { instruction, orderId })`, `updateRecipeStep(recipeId, stepId, { instruction, orderId })`, `deleteRecipeStep(recipeId, stepId)`.

PUT accepts the same body as POST and returns the updated step. DELETE returns `204 No Content`.

## Recipe photos

| Method and path                                      | Access                                                  | Purpose                           |
| ---------------------------------------------------- | ------------------------------------------------------- | --------------------------------- |
| `GET /recipe/recipes/{recipeId}/photos`              | Public for a public recipe; author for a private recipe | List photos in `order_id` order.  |
| `POST /recipe/recipes/{recipeId}/photos`             | Recipe author + profile + CSRF                          | Add a photo.                      |
| `PUT /recipe/recipes/{recipeId}/photos/{photoId}`    | Recipe author + profile + CSRF                          | Replace a photo and/or its order. |
| `DELETE /recipe/recipes/{recipeId}/photos/{photoId}` | Recipe author + profile + CSRF                          | Delete a photo.                   |

POST body uses **raw Base64** (not a `data:image/...;base64,` URL):

```json
{ "imageData": "<base64-encoded-bytes>", "orderId": 1 }
```

`imageData` is required and limited to 5 MB after decoding; `orderId` must be a positive integer. Returned `image_data` is Base64 JSON text. A repeated photo order for one recipe returns `409`.

Frontend helpers: `getRecipePhotos(recipeId)`, `addRecipePhoto(recipeId, { imageData, orderId })`, `updateRecipePhoto(recipeId, photoId, { imageData, orderId })`, `deleteRecipePhoto(recipeId, photoId)`.

PUT accepts the same body as POST and returns the updated photo. DELETE returns `204 No Content`.

## Recipe comments

| Method and path                                          | Access                                                           | Purpose                          |
| -------------------------------------------------------- | ---------------------------------------------------------------- | -------------------------------- |
| `GET /recipe/recipes/{recipeId}/comments`                | Public for a public recipe; author for a private recipe          | List comments in creation order. |
| `POST /recipe/recipes/{recipeId}/comments`               | Authenticated + profile + CSRF; recipe must be visible to caller | Add a comment.                   |
| `PUT /recipe/recipes/{recipeId}/comments/{commentId}`    | Comment author + profile + CSRF                                  | Edit your own comment.           |
| `DELETE /recipe/recipes/{recipeId}/comments/{commentId}` | Comment author or recipe author + profile + CSRF                 | Delete a comment.                |

POST body:

```json
{ "value": "This was delicious!" }
```

`value` is required (up to 10,000 characters). The backend supplies the profile ID; callers cannot pin their own comment. New comments have `is_pinned: false`.

Frontend helpers: `getRecipeComments(recipeId)`, `addRecipeComment(recipeId, value)`, `updateRecipeComment(recipeId, commentId, value)`, `deleteRecipeComment(recipeId, commentId)`.

PUT accepts `{ "value": "Updated comment" }` and returns the updated comment. DELETE returns `204 No Content`.

## Reactions

| Method and path                               | Access                                                           | Purpose                         |
| --------------------------------------------- | ---------------------------------------------------------------- | ------------------------------- |
| `GET /recipe/reactions`                       | Public                                                           | List available reaction types.  |
| `POST /recipe/reactions`                      | `ROLE_ADMIN` + CSRF                                              | Add a reaction type.            |
| `PUT /recipe/reactions/{reactionId}`          | `ROLE_ADMIN` + CSRF                                              | Replace a reaction type.        |
| `DELETE /recipe/reactions/{reactionId}`       | `ROLE_ADMIN` + CSRF                                              | Delete an unused reaction type. |
| `GET /recipe/recipes/{recipeId}/reactions`    | Public for a public recipe; author for a private recipe          | List reactions on the recipe.   |
| `POST /recipe/recipes/{recipeId}/reactions`   | Authenticated + profile + CSRF; recipe must be visible to caller | React to a recipe.              |
| `PUT /recipe/recipes/{recipeId}/reactions`    | Authenticated + profile + CSRF; recipe must be visible to caller | Change your existing reaction.  |
| `DELETE /recipe/recipes/{recipeId}/reactions` | Authenticated + profile + CSRF; recipe must be visible to caller | Remove your reaction.           |

Reaction catalog POST body:

```json
{ "name": "like", "description": "Like this recipe", "weighting": 1 }
```

`name` is required (up to 100 characters), description is optional (up to 10,000), and weighting defaults to `1` and cannot be negative. Catalog writes require `ROLE_ADMIN`; this project currently grants accounts `ROLE_USER`, so the frontend cannot create catalog entries until admin-role management is available.

Recipe reaction POST body:

```json
{ "reactionId": 1 }
```

The backend supplies the profile ID. The same profile can add only one reaction per recipe; a second POST attempt returns `409`. Use PUT to replace that existing reaction and DELETE to remove it; DELETE returns `204 No Content`.

Frontend helpers: `getReactions()`, `addReaction(...)`, `updateReaction(reactionId, ...)`, `deleteReaction(reactionId)`, `getRecipeReactions(recipeId)`, `addRecipeReaction(recipeId, reactionId)`, `updateRecipeReaction(recipeId, reactionId)`, `deleteRecipeReaction(recipeId)`.

## Profiles

| Method and path             | Access                           | Purpose                                                          |
| --------------------------- | -------------------------------- | ---------------------------------------------------------------- |
| `GET /recipe/me/profile`    | Authenticated + profile required | Read the signed-in user’s profile.                               |
| `POST /recipe/me/profile`   | Authenticated + CSRF             | Create and link the signed-in user’s profile.                    |
| `PUT /recipe/me/profile`    | Authenticated + profile + CSRF   | Replace the signed-in user’s profile fields.                     |
| `DELETE /recipe/me/profile` | Authenticated + profile + CSRF   | Delete the signed-in user’s profile if it has no dependent data. |

POST body:

```json
{
  "firstName": "Alice",
  "surname": "Baker",
  "profilePictureThumbnail": "<optional raw Base64>"
}
```

`firstName` and `surname` are required (up to 100 characters each); the optional thumbnail is raw Base64 up to 2 MB decoded. A profile can only be created once per account; duplicates return `409`. Signup intentionally remains username/email/password only, so profile setup happens afterward.

Frontend helpers: `getMyProfile()`, `createMyProfile(...)`, `updateMyProfile(...)`, `deleteMyProfile()`.

PUT accepts the same body as profile creation and returns the updated profile. If `profilePictureThumbnail` is omitted, the current thumbnail is cleared. DELETE returns `204 No Content`; it returns `409` if recipes, comments, reactions, preferences, or other records still reference the profile. Successful deletion unlinks the profile from the account.

## Preference types, values, and user preferences

| Method and path                                             | Access                           | Purpose                                         |
| ----------------------------------------------------------- | -------------------------------- | ----------------------------------------------- |
| `GET /recipe/preference-types`                              | Public                           | List preference categories.                     |
| `POST /recipe/preference-types`                             | `ROLE_ADMIN` + CSRF              | Add a category.                                 |
| `PUT /recipe/preference-types/{typeId}`                     | `ROLE_ADMIN` + CSRF              | Replace a category.                             |
| `DELETE /recipe/preference-types/{typeId}`                  | `ROLE_ADMIN` + CSRF              | Delete an unused category.                      |
| `GET /recipe/preference-types/{typeId}/values`              | Public                           | List values in a category.                      |
| `POST /recipe/preference-types/{typeId}/values`             | `ROLE_ADMIN` + CSRF              | Add a value to a category.                      |
| `PUT /recipe/preference-types/{typeId}/values/{valueId}`    | `ROLE_ADMIN` + CSRF              | Replace a value in the category.                |
| `DELETE /recipe/preference-types/{typeId}/values/{valueId}` | `ROLE_ADMIN` + CSRF              | Delete an unused value.                         |
| `GET /recipe/me/preferences`                                | Authenticated + profile required | Read the signed-in user’s preferences.          |
| `POST /recipe/me/preferences`                               | Authenticated + profile + CSRF   | Add a preference for the signed-in user.        |
| `PUT /recipe/me/preferences/{preferenceId}`                 | Authenticated + profile + CSRF   | Change one of the signed-in user’s preferences. |
| `DELETE /recipe/me/preferences/{preferenceId}`              | Authenticated + profile + CSRF   | Remove one of the signed-in user’s preferences. |

Category POST body:

```json
{ "name": "diet", "description": "Dietary preference category" }
```

Category name is required (up to 200 characters); description is optional (up to 10,000). Names are unique.

Value POST body:

```json
{ "value": "vegetarian" }
```

The `typeId` is in the URL; `value` is required (up to 200 characters).

User preference POST body:

```json
{ "preferenceTypeId": 1, "preferenceValueId": 2 }
```

Both IDs must be positive integers, and the selected value must belong to the selected type. A profile may have only one value per preference type; duplicates return `409`. The profile ID is always derived from the signed-in user.

Frontend helpers: `getPreferenceTypes()`, `addPreferenceType(...)`, `updatePreferenceType(typeId, ...)`, `deletePreferenceType(typeId)`, `getPreferenceValues(typeId)`, `addPreferenceValue(typeId, value)`, `updatePreferenceValue(typeId, valueId, value)`, `deletePreferenceValue(typeId, valueId)`, `getMyPreferences()`, `addMyPreference(preferenceTypeId, preferenceValueId)`, `updateMyPreference(preferenceId, preferenceTypeId, preferenceValueId)`, `deleteMyPreference(preferenceId)`.

Catalog PUTs accept their corresponding POST body and return the updated record. User preference PUT accepts the same body as POST and returns the updated link. Deletes return `204 No Content`; catalog records cannot be deleted while referenced. User preference deletes only affect the authenticated user’s profile.

## Status, errors, and current API limits

Common statuses:

| Status | Meaning                                                                                                   |
| ------ | --------------------------------------------------------------------------------------------------------- |
| `200`  | Successful read or signup; `/recipe/up` currently returns the `ACCEPTED` enum value as its body.          |
| `201`  | Record created.                                                                                           |
| `204`  | Successful login, logout, or delete; no response body.                                                    |
| `400`  | Invalid or incomplete request data.                                                                       |
| `401`  | Missing/invalid/expired login for a protected operation, or invalid login credentials.                    |
| `403`  | Missing/invalid CSRF token, insufficient role, or not the recipe owner for an owner-only write.           |
| `404`  | Record not found or not visible to the caller, including a private recipe not owned by the caller.        |
| `409`  | Duplicate/foreign-key conflict, existing profile, missing required profile setup, or uniqueness conflict. |

Successful PUT requests return `200 OK` with the updated record.

Other exposed backend endpoints:

- `GET /recipe/up`: basic status endpoint; its handler currently returns the `ACCEPTED` enum value as the response body.
- `GET /recipe/test`: authenticated diagnostic endpoint; responds with the text `test`.
- `GET /actuator/health`: public health check.
- `/v3/api-docs/**`, `/swagger-ui/**`, and `/swagger-ui.html`: Swagger/OpenAPI pages are public when enabled.

All recipe-domain resources now expose the applicable GET, POST, PUT, and DELETE operations described above. Relationship records with no independently editable fields (recipe ingredients) can be removed and re-added; their data is not updated in place. The recipe API does not currently accept or return an `is_draft` field. Signup creates no profile; recipe creation, comments, reactions, and preferences need profile setup. There is no admin-role assignment UI/API, so preference/reaction catalog writes are not available to normal accounts.
