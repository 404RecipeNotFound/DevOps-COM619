# Backend API reference for the frontend

Every endpoint the frontend uses on the Spring backend ([COM619-Controller](https://github.com/404RecipeNotFound/COM619-Controller)). The typed helpers are in [`src/auth/api/`](../src/auth/api/), one file per group below.

## Request setup

- In development Vite proxies `/api/v1`, `/guest` and `/recipe` to the backend (see [`vite.config.ts`](../vite.config.ts)), so use relative URLs.
- Everything except signup and login needs the token from login, sent as `Authorization: Bearer <token>`. The helpers add it.
- Requests and responses are JSON in camelCase, apart from photo uploads. Records are identified by `uuid`.
- Errors have a `detail` saying what went wrong, which becomes the message of the `ApiError` the helpers throw. A request without a valid token gets a `403` with no body.

## Account

| Endpoint                   | Body                                             | Returns                                                                                  |
| -------------------------- | ------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| `POST /api/v1/auth/signup` | `{ emailAddress, password, firstName, surname }` | The new account. Doesn't sign in, and an email that's already in use is a `403` or `500` |
| `POST /api/v1/auth/login`  | `{ emailAddress, password }`                     | `{ token, expiresIn }`, with `expiresIn` in milliseconds. Wrong details are `401`/`403`  |
| `GET /api/v1/auth/me`      |                                                  | `{ uuid, email, firstName, surname, profilePictureThumbnail, createdAt, ... }`           |

There is no logout endpoint, signing out forgets the token.

## Recipes

| Endpoint                | Who can use it                           | What it does                                                                                                          |
| ----------------------- | ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `GET /guest/tiles`      | Signed in users (meant to be for guests) | A page of published, public recipes, newest first, in `content`. Takes `page` (from 0) and `size` (100 by default)    |
| `POST /recipe`          | Signed in users                          | Creates a private draft from an optional `{ title, description }`                                                     |
| `GET /recipe/{uuid}`    | Signed in users, or the author if hidden | The whole recipe with its `steps`, `ingredients` and `photos`. Drafts and private recipes are `403` for everyone else |
| `PUT /recipe/{uuid}`    | Recipe author                            | Replaces everything except the photos                                                                                 |
| `DELETE /recipe/{uuid}` | Recipe author                            | Deletes the recipe and everything on it. The frontend doesn't use this yet                                            |

`PUT` body:

```json
{
  "title": "Scones",
  "description": null,
  "preparationTime": 15,
  "timeToCook": 12,
  "yield": 8,
  "isPublic": true,
  "isDraft": false,
  "steps": [{ "instruction": "Rub in the butter.", "orderId": 1 }],
  "ingredients": [
    { "ingredientUuid": "550e8400-e29b-41d4-a716-446655440008", "measurement": "50g" }
  ]
}
```

- `isPublic`, `isDraft`, `steps` and `ingredients` are always required.
- Times are 0 to 1440 minutes and `yield` is a whole number of at least 1.
- Every ingredient needs a `measurement` of up to 100 characters, and can only be in a recipe once.
- Published recipes (`isDraft: false`) need both times, a yield, a step and an ingredient.

## Photos

| Endpoint                                         | What it does                                                                      |
| ------------------------------------------------ | --------------------------------------------------------------------------------- |
| `POST /recipe/{recipeUuid}/photos`               | Adds a photo after the others. Form data, with the file in a field called `photo` |
| `DELETE /recipe/{recipeUuid}/photos/{photoUuid}` | Deletes a photo                                                                   |

Both are for the recipe author. Photos are JPEG or PNG up to 5MB (`413` if larger), and a recipe can have 10 (`409` after that). They come back as Base64 in `imageData`. They can't be reordered, so the frontend uploads any that moved again.

## Comments

| Endpoint                                             | Who can use it                          | What it does                                                          |
| ---------------------------------------------------- | --------------------------------------- | --------------------------------------------------------------------- |
| `GET /recipe/{recipeUuid}/comments`                  | Anyone who can see the recipe           | Pinned first, then newest first, each with its `replies` oldest first |
| `POST /recipe/{recipeUuid}/comments`                 | Anyone who can see the recipe           | `{ value, parentCommentUuid }`, where the parent is only for replies  |
| `PATCH /recipe/{recipeUuid}/comments/{commentUuid}`  | Comment author, or recipe author to pin | `{ value }` to edit it, `{ isPinned }` to pin it (up to 3)            |
| `DELETE /recipe/{recipeUuid}/comments/{commentUuid}` | Comment author or recipe author         | Deletes it and its replies                                            |

The frontend shows replies, but doesn't have a way to reply or pin yet.

## Likes and favourites

| Endpoint                                                   | What it does                                             |
| ---------------------------------------------------------- | -------------------------------------------------------- |
| `GET /recipe/{recipeUuid}/reactions`                       | `{ likesCount, favouritesCount, isLiked, isFavourited }` |
| `PUT` or `DELETE /recipe/{recipeUuid}/reactions/like`      | Adds or removes the signed in user's like                |
| `PUT` or `DELETE /recipe/{recipeUuid}/reactions/favourite` | Adds or removes it from the signed in user's favourites  |

Repeating one changes nothing. `PUT` returns the same as `GET`.

## Stats

`GET /recipe/me/stats?days=15&timeZone=Europe/London` returns the signed in user's totals, likes per day and counts for each recipe. It only counts published, public recipes. `days` is 1 to 365, and `timeZone` decides when each day starts.

## Not in the backend yet

The frontend already calls these three, and shows an error until they exist.

### My recipes

`GET /recipe/me/recipes` lists recipes for the My recipes page, most recently updated first. It returns `401` if nobody is signed in, and `[]` when nothing matches.

Every filter is optional, and leaving one out means it isn't filtered on:

| Parameter      | `true`                       | `false`                                              |
| -------------- | ---------------------------- | ---------------------------------------------------- |
| `isDraft`      | Drafts                       | Published recipes                                    |
| `isPublic`     | Public recipes               | Private recipes                                      |
| `belongsToYou` | The signed in user's recipes | Other people's, only if the user has favourited them |
| `favourited`   | The user's favourites        | Anything else                                        |

Other people's drafts and private recipes are never returned, even if they're favourites.

```json
[
  {
    "uuid": "...",
    "title": "Scones",
    "description": null,
    "isDraft": false,
    "isPublic": true,
    "belongsToYou": true,
    "isFavourited": false,
    "createdAt": "2026-12-08T22:43:44Z",
    "updatedAt": "2026-12-08T22:50:12Z"
  }
]
```

The `recipes` table needs an `updated_at` column for this, set whenever the recipe or its photos change.

### Profile

These are in `AccountController` on the backend's `feature/code-clean-up-hag` branch, but aren't in `Develop`. Both return the updated account.

| Endpoint                       | Body                                                                                                     |
| ------------------------------ | -------------------------------------------------------------------------------------------------------- |
| `PUT /account`                 | `{ firstName, surname }`                                                                                 |
| `PUT /account/profile-picture` | Form data, with the file in a field called `profilePicture`. The form allows JPG, PNG and WebP up to 2MB |

### Other gaps

| Missing                                  | What happens for now                                                                                            |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Listing ingredients, and adding new ones | Recipes can only use a copy of the backend's seed data, [`src/data/ingredients.ts`](../src/data/ingredients.ts) |
| Reading recipes and comments as a guest  | `GET /guest/tiles`, `GET /recipe/{uuid}` and its comments refuse guests, so they're asked to sign in            |
| WebP recipe photos                       | The editor allows them, but the backend refuses the upload                                                      |
| Step titles and photo captions           | They stay on the page after saving, but are gone after a reload                                                 |
| Comment counts and author names on tiles | Counts take an extra request for every tile, and the author only shows on your own                              |
