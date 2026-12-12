# Backend API reference for the frontend

This document lists the HTTP endpoints of the Spring backend (COM619-Controller) and the frontend code that calls
them. Every endpoint is under `/api/v1`. The frontend reaches them through the handlers in
[`src/api/`](../src/api/), described in [`internal/api_handler_format.md`](internal/api_handler_format.md).

One endpoint comes from a backend pull request that is open but not yet merged into `Develop`: **changing your
name** (branch `62-update-user-information`). It is marked _(PR)_ below, and answers 404 against `Develop` until
that branch is merged.

## Identifiers

Every record is identified by its **uuid only**. The backend never sends a numeric database id, path parameters are
uuids, and request bodies reference other records by uuid (`ingredientUuid`, `parentCommentUuid`). A path parameter
that isn't a uuid is a 400. The frontend checks that a recipe link is a uuid before calling the API, so `/recipes/1`
shows "not found" without sending a request.

## Request setup

In development, Vite proxies `/api/` to `VITE_API_PROXY_TARGET` (default `http://localhost:8082`). In production the
reverse proxy must send `/api/` to the controller on the same origin. Requests use relative URLs.

| Aspect | How it works |
| :-- | :-- |
| Auth | `POST /auth/login` returns a JWT. Signed-in calls send `Authorization: Bearer <jwt>`. Public calls never send it, because the backend's `JwtAuthFilter` rejects an expired token with a 403 even on a public endpoint. |
| CSRF | Every `POST`, `PUT`, `PATCH` and `DELETE` first calls `GET /auth/csrf` and sends the token as `X-CSRF-TOKEN`. It is tied to the `JSESSIONID` cookie, so requests use `credentials: 'same-origin'`. |
| Bodies | JSON in camelCase, except uploads, which are `multipart/form-data`. |
| Dates | `LocalDateTime` fields are ISO strings with no time zone (`2026-12-12T13:41:24.123`). Comment times are `Instant`s, ending in `Z`. |
| Images | `byte[]` fields in JSON (recipe photos, tile photos) are Base64 strings. Profile pictures are served as raw `image/png`. |
| Errors | RFC 9457 `ProblemDetail` bodies. `detail` holds the reason, e.g. `"A published recipe needs a yield"`. |
| Anonymous | An anonymous call to a protected endpoint is an empty **403**, not a 401. |
| Paging | List endpoints take `page` (zero-based) and `size`, and return a Spring `Page` (`content` plus paging fields). |

## Endpoints

### Authentication (`AuthenticationController`, `authApi`)

| Method and path | Access | Purpose |
| :-- | :-- | :-- |
| `GET /auth/csrf` | Public | Get a CSRF token (`{ token }`). Used before every write. |
| `POST /auth/signup` | Public + CSRF | Create an account. Doesn't sign in. |
| `POST /auth/login` | Public + CSRF | Check email and password. Returns `{ token, expiresIn }`, where `expiresIn` is in milliseconds. |
| `GET /auth/me` | JWT | The signed-in account (`UserDetailDto`). |

Signup body: `{ emailAddress, password, firstName?, surname?, agreedToPrivacyPolicy, agreedToTermsOfService }`. Both
agreements must be `true`, or the answer is 400. There is no logout endpoint on `Develop`: signing out forgets the
token in the browser.

### Policies (`PolicyController`, `policyApi`)

| Method and path | Access |
| :-- | :-- |
| `GET /policies/privacy-policy` | Public |
| `GET /policies/terms-of-use` | Public |
| `GET /policies/illegal-content-risk-assessment` | Public |
| `GET /policies/childrens-access-assessment` | Public |
| `GET /policies/childrens-risk-assessment` | Public |

Each returns `{ name, content }`, with the content in Markdown, or 404 while the document is unpublished. The three
Online Safety Act assessments stay 404 until the team publishes them. The frontend has pages for the first two only.

### Home feed (`GuestController`, `guestApi`)

| Method and path | Access | Purpose |
| :-- | :-- | :-- |
| `GET /guest/tiles?page=0&size=100` | Public | Public, published recipes, newest first. |

Each `RecipeTileDto` has `uuid`, `title`, `description`, `authorUuid`, `photo` (the first photo as Base64, or null),
`photoType`, `likesCount` and `favouritesCount`. For a signed-in viewer, the home page also asks for each tile's
reactions (to show what they've liked) and comments (to show a count). Guests see no comment count, because reading
comments needs an account.

### Recipes (`RecipeEditorController`, `recipeApi`)

| Method and path | Access | Purpose |
| :-- | :-- | :-- |
| `GET /recipe/{uuid}` | JWT | The full recipe (`RecipeDetailDto`) with its ingredients, photos and steps. Drafts and private recipes are 403 to anyone but their author. |
| `GET /recipe/me?page=0&size=100` | JWT | The signed-in user's own recipes, drafts and private ones included, newest first (`RecipeSummaryDto`: `uuid, title, description, isPublic, isDraft, createdAt`). |
| `POST /recipe` | JWT + CSRF | Create a private draft. Optional body `{ title, description }`. A blank title becomes `Untitled Recipe`. Returns 201. |
| `PUT /recipe/{uuid}` | Author + CSRF | Replace the whole recipe apart from its photos. |
| `DELETE /recipe/{uuid}` | Author + CSRF | Delete the recipe and everything attached to it. Returns 204. |

`GET /recipe/me` is new on the backend for the My recipes page, and goes in with this change. It is a literal path,
so Spring matches it ahead of `GET /recipe/{uuid}`.

The `PUT` body (`UpdateRecipeRequest`):

```json
{
  "title": "Shortbread",
  "description": "Buttery and short.",
  "timeToCook": 20,
  "preparationTime": 15,
  "portion": 12,
  "isPublic": true,
  "isDraft": false,
  "steps": [{ "uuid": null, "instruction": "Cream the butter and sugar.", "orderId": 1 }],
  "ingredients": [
    {
      "uuid": null,
      "ingredientUuid": "550e8400-e29b-41d4-a716-446655440017",
      "measurement": "175g",
      "description": null
    }
  ]
}
```

The backend's rules (`RecipePolicy`), which the recipe form checks first:

- `isDraft`, `isPublic`, `steps` and `ingredients` are always required.
- Times are 0 to 1440 minutes. `portion` (the yield) is a whole number of at least 1.
- Every step needs an instruction and a unique `orderId`.
- Every ingredient needs an `ingredientUuid` from the catalogue (see below) and a `measurement` of up to 100
  characters. Each ingredient can only appear once.
- Publishing (`isDraft: false`) also needs at least one step, at least one ingredient, a portion and both times.
- A row's `uuid` is `null` for a new row. Sending back an existing row's uuid keeps it. Rows left out are deleted.

**Ingredients come from a fixed catalogue.** The backend has no endpoint to list or add ingredients, and answers
400 "Unknown ingredient" to anything not in its seed data (`ingredients.csv`, 50 baking ingredients). The frontend
keeps a copy in [`src/data/ingredients.ts`](../src/data/ingredients.ts), with the same uuids, and the recipe form
picks from it in a search modal. **If the seed file changes, update that list to match.**

The backend doesn't store step titles or photo captions. The form lets you fill them in and they stay on the page
after saving, but they're gone after a reload.

### Recipe photos (`RecipePhotoController`, `photoApi`)

| Method and path | Access | Purpose |
| :-- | :-- | :-- |
| `POST /recipe/{recipeUuid}/photos` | Author + CSRF | Upload one photo, as multipart part `photo`. It goes after the existing ones. Returns 201 with the `RecipePhotoDto`. |
| `DELETE /recipe/{recipeUuid}/photos/{photoUuid}` | Author + CSRF | Delete one photo. |

Photos must be JPEG or PNG, up to 5MB, and at most 10 per recipe (409 past that). The backend re-encodes every
upload and strips its metadata. Photos are read back as part of `RecipeDetailDto`, in `orderId` order.

There is no endpoint to reorder photos. To move one, the frontend deletes it and everything after it, then uploads
them again in the new order.

### Comments (`RecipeCommentController`, `commentApi`)

| Method and path | Access | Purpose |
| :-- | :-- | :-- |
| `GET /recipe/{recipeUuid}/comments` | JWT | Top-level comments, each with its `replies`. |
| `POST /recipe/{recipeUuid}/comments` | JWT + CSRF | Add a comment `{ value }`, or a reply `{ value, parentCommentUuid }`. Returns 201. |
| `PATCH /recipe/{recipeUuid}/comments/{commentUuid}` | JWT + CSRF | Change the text `{ value }` (comment's author only) or pin it `{ isPinned }` (recipe's author only). |
| `DELETE /recipe/{recipeUuid}/comments/{commentUuid}` | Comment's or recipe's author + CSRF | Delete a comment and its replies. Returns 204. |

`RecipeCommentDto` has `uuid`, `recipeUuid`, `authorUuid`, `authorDisplayName` (first name and surname, or
"Anonymous"), `parentCommentUuid`, `value`, `isPinned`, `createdAt`, `lastModified` and `replies`.

- Replies are one level deep. A reply to a reply is a 400.
- Only top-level comments can be pinned, and at most 3 per recipe (409 past that).
- Comments on a draft or private recipe are 403 to anyone but its author.
- The page shows authors' pictures from `GET /user/{uuid}/profile-picture`.

### Likes and favourites (`RecipeReactionController`, `reactionApi`)

| Method and path | Access | Purpose |
| :-- | :-- | :-- |
| `GET /recipe/{recipeUuid}/reactions` | JWT | `{ likesCount, favouritesCount, isLiked, isFavourited }`. |
| `PUT /recipe/{recipeUuid}/reactions/like` | JWT + CSRF | Like it. Doing it again changes nothing. |
| `DELETE /recipe/{recipeUuid}/reactions/like` | JWT + CSRF | Remove your like. Returns 204. |
| `PUT /recipe/{recipeUuid}/reactions/favourite` | JWT + CSRF | Add it to your favourites. |
| `DELETE /recipe/{recipeUuid}/reactions/favourite` | JWT + CSRF | Remove it from your favourites. Returns 204. |

### My stats (`UserStatsController`, `statsApi`)

| Method and path | Access | Purpose |
| :-- | :-- | :-- |
| `GET /recipe/me/stats?days=15&timeZone=Europe/London` | JWT | The user's totals, likes per day, and counts per recipe (`UserStatsDto`). |

Only published, public recipes are counted. `days` is 1 to 365. The frontend sends the browser's time zone so each
like falls on the user's own day.

### Profile pictures (`ProfilePictureController`, `userApi`)

| Method and path | Access | Purpose |
| :-- | :-- | :-- |
| `GET /user/me/profile-picture` | JWT | Your picture as `image/png`, or 404 when there isn't one. |
| `GET /user/{userUuid}/profile-picture` | JWT | Anyone's picture, e.g. a comment author's. |
| `PUT /user/me/profile-picture` | JWT + CSRF | Upload as multipart part `picture`. PNG or JPEG (converted to PNG), up to 4096px each way and 5MB. |
| `DELETE /user/me/profile-picture` | JWT + CSRF | Remove your picture. |

`Develop` also has `UserAvatarController` (`POST /account/avatar` with part `avatar`, and `GET /account/avatar`),
which writes the same picture. The frontend doesn't use it (see the gaps below).

Because the picture endpoints need a JWT, they can't be used as a plain `<img src>`. The frontend fetches them as
Blobs and shows them as data URLs.

### Changing your name (`UserProfileController`, `accountApi`) _(PR)_

| Method and path | Access | Purpose |
| :-- | :-- | :-- |
| `PUT /account/profile` | JWT + CSRF | `{ firstName, surname }`. Both are required. Blank, emoji or over 255 characters is a 400. |

## Status codes

| Status | Meaning |
| :-- | :-- |
| `200` | Successful read, update, sign up or log in. |
| `201` | Record created (recipe draft, photo, comment). |
| `204` | Successful delete, or a write with nothing to return. |
| `400` | Invalid request; `detail` says why. |
| `401` | Wrong email or password. |
| `403` | Missing or bad CSRF token, an anonymous call to a protected endpoint, a bad or expired JWT, someone else's draft or private recipe, or not the author for an author-only change. |
| `404` | Record not found, or a policy that hasn't been published. |
| `409` | Over a limit: 10 photos, or 3 pinned comments. |
| `413` | Upload larger than 5MB. |
| `500` | Anything unhandled, including signing up with an email that is already taken. |

## Gaps and things that don't match

- **No ingredient list endpoint.** The catalogue is copied into the frontend (see Recipes).
- **No logout on `Develop`.** Signing out only forgets the token, which stays valid until it expires.
- **A duplicate email on sign up returns 500**, not 409, so the form can't say "email taken".
- **No photo reordering.** The frontend re-uploads photos to change their order. The backend re-encodes each
  upload, so a JPEG loses a little quality every time it moves.
- **Pinning a comment changes its `lastModified`**, so a pinned comment shows as "edited".
- **CORS only allows `GET` and `POST` from `http://localhost:8005`.** That's fine while the frontend and API share
  an origin through the proxy. Calling the API cross-origin would need `PUT`, `PATCH`, `DELETE` and the
  `X-CSRF-TOKEN` header added.
- **Two endpoints write the profile picture.** `/account/avatar` and `/user/me/profile-picture` both save to the same
  column. `/account/avatar` stores the upload as it is: it doesn't strip metadata (a phone photo can carry its GPS
  location), convert to PNG or check the size in pixels. `/user/...` always serves the picture as `image/png`, even
  when `/account/avatar` stored a JPEG. The frontend only uses `/user/...`.
- **Changing your name (branch 62) isn't merged yet**, so the account page's name fields get a 404 against
  `Develop`.
