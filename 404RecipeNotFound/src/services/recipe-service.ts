//Recipes, through the real controllers (see src/api): RecipeEditorController for the recipe itself with its steps
//and ingredients, RecipePhotoController for photos, GuestController for the home feed and RecipeReactionController
//for likes and favourites.
//
//Saving a recipe sends the whole editor state in one PUT (everything but the photos), then deletes and uploads
//photos one at a time. A new recipe is first created as an empty draft (POST) so it has a uuid to save to.
//
//The backend has nowhere to keep step titles or photo captions. Those stay on the page after saving but aren't
//stored, so they're gone after a reload.
import {
  ApiError,
  guestApi,
  isLastPage,
  photoApi,
  reactionApi,
  recipeApi,
  commentApi,
  type PageDto,
  type ReactionKind,
  type RecipeDetailDto,
  type RecipePhotoDto,
  type RecipeSummaryDto,
  type RecipeTileDto,
  type UpdateRecipeRequest,
} from '@/api'
import { findIngredient } from '@/data/ingredients'
import { dataUrlToBlob, toDataUrl } from '@/utils/base64-image'
import { countComments } from '@/services/comment-service'

export interface RecipeIngredient {
  //the recipe's row uuid once saved, a random one until then (see saved)
  id: string
  //the catalogue entry (src/data/ingredients.ts), empty until one is picked
  ingredientId: string
  name: string
  //e.g. "200g", "2 tbsp". The backend calls it the measurement and requires it
  quantity: string
  //an optional note the backend keeps, e.g. "softened". Not editable yet, but kept when saving
  note?: string
  //true when id is the backend's row uuid, so saving keeps the row rather than making a new one
  saved?: boolean
}

export interface RecipeInstruction {
  id: string
  //not stored by the backend
  title: string
  body: string
  saved?: boolean
}

export interface RecipeImage {
  //the photo's uuid once uploaded
  id: string
  url: string
  //not stored by the backend
  caption: string
}

export interface Recipe {
  //the recipe's uuid, empty for a new recipe that hasn't been saved
  id: string
  //the uuid of whoever wrote it, compared against the signed in user to decide who can edit
  ownerId: string
  title: string
  description: string
  //a whole number of portions as text, so the form can hold it while it's being typed. Empty when not set
  yield: string
  prepMinutes: number
  cookMinutes: number
  ingredients: RecipeIngredient[]
  instructions: RecipeInstruction[]
  gallery: RecipeImage[]
  isDraft: boolean
  //private recipes are only ever shown to their owner
  isPublic: boolean
}

//a gallery image picked in the form that hasn't been uploaded yet, its url is a local preview until it's saved
export interface NewRecipeImage extends RecipeImage {
  file?: File
}

export interface RecipeChanges extends Omit<Recipe, 'gallery'> {
  gallery: NewRecipeImage[]
}

//a recipe tile on the home page
export interface RecipeSummary {
  id: string
  ownerId: string
  title: string
  description: string
  //the first photo as a data URL, empty when it has none
  imageUrl: string
  likes: number
  favourites: number
  //only known for a signed in viewer, as reading comments needs an account
  comments?: number
  //whether the signed in user has liked or favourited it
  liked: boolean
  favourited: boolean
}

//thrown when a new recipe was created but something after that (the details, photos...) failed, so the page can
//carry on from the saved recipe instead of creating it again
export class PartialSaveError extends Error {
  constructor(
    message: string,
    public readonly recipe: Recipe,
  ) {
    super(message)
  }
}

//the backend's limits (RecipePolicy, RecipePhotoPolicy)
export const MAX_MINUTES = 24 * 60
export const MAX_PHOTOS = 10
export const MEASUREMENT_MAX_LENGTH = 100

//what the editor starts from for "New recipe" - it only lives in the page until it's saved.
//the empty id is how the rest of the app tells it apart from a saved recipe
export const blankRecipe = (ownerId: string): Recipe => ({
  id: '',
  ownerId,
  title: '',
  description: '',
  yield: '',
  prepMinutes: 0,
  cookMinutes: 0,
  ingredients: [],
  instructions: [],
  gallery: [],
  isDraft: true,
  isPublic: true,
})

export const isUnsaved = (recipe: Recipe) => !recipe.id

const NOT_FOUND = 'We could not find that recipe.'

//what to tell the user for each status the backend gives back
//the backend's own reason is used for a 400, as it says exactly what was wrong ("A published recipe needs a yield")
const STATUS_MESSAGES: Record<number, (e: ApiError, reading: boolean) => string> = {
  400: (e) => `Your recipe was not accepted: ${e.message}`,
  401: () => 'You need to be signed in to do that.',
  //a draft or private recipe is a 403 to anyone but its author, which to them is the same as not existing
  403: (_e, reading) => (reading ? NOT_FOUND : 'You can only edit recipes you own.'),
  404: () => NOT_FOUND,
  413: () => 'One of your photos is too large, please choose one under 5MB.',
}

//anything else (a 409, a network error) already carries a message fit to show, so it's passed on as it is
const errorMessage = (e: unknown, { reading = false } = {}): string => {
  if (e instanceof ApiError) {
    const forStatus = STATUS_MESSAGES[e.status]
    if (forStatus) return forStatus(e, reading)
  }
  return e instanceof Error ? e.message : 'Something went wrong, please try again.'
}

const friendly = async <T>(action: () => Promise<T>, options?: { reading?: boolean }) => {
  try {
    return await action()
  } catch (e) {
    if (e instanceof PartialSaveError) throw e
    throw new Error(errorMessage(e, options))
  }
}

//records are only ever addressed by uuid. Anything else (an old numeric link, a typo) can't be a recipe
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const toApiId = (recipeId: string) => {
  if (!UUID_PATTERN.test(recipeId)) throw new Error(NOT_FOUND)
  return recipeId
}

const photoUrl = (base64: string, type: string | null) =>
  type ? `data:${type};base64,${base64}` : toDataUrl(base64)

const byOrder = <T extends { orderId: number }>(rows: T[]) =>
  [...rows].sort((a, b) => a.orderId - b.orderId)

const fromDetail = (recipe: RecipeDetailDto): Recipe => ({
  id: recipe.uuid,
  ownerId: recipe.authorUuid,
  title: recipe.title,
  description: recipe.description ?? '',
  yield: recipe.portion ? String(recipe.portion) : '',
  prepMinutes: recipe.preparationTime ?? 0,
  cookMinutes: recipe.timeToCook ?? 0,
  instructions: byOrder(recipe.steps).map((step) => ({
    id: step.uuid,
    title: '',
    body: step.instruction,
    saved: true,
  })),
  ingredients: recipe.ingredients.map((row) => ({
    id: row.uuid,
    ingredientId: row.ingredientUuid,
    name: row.ingredientName,
    quantity: row.measurement,
    ...(row.description && { note: row.description }),
    saved: true,
  })),
  gallery: byOrder(recipe.photos).map((photo) => ({
    id: photo.uuid,
    url: photoUrl(photo.imageData, photo.imageType),
    caption: '',
  })),
  isDraft: recipe.isDraft,
  isPublic: recipe.isPublic,
})

//the My recipes list only shows the top level fields, the lists stay empty
const fromSummary = (recipe: RecipeSummaryDto, ownerId: string): Recipe => ({
  ...blankRecipe(ownerId),
  id: recipe.uuid,
  title: recipe.title,
  description: recipe.description ?? '',
  isDraft: recipe.isDraft,
  isPublic: recipe.isPublic,
})

const loadRecipe = async (id: string): Promise<Recipe> => fromDetail(await recipeApi.getRecipe(id))

//every page of a paged list, one after another, as each page says whether there's another.
//Capped at 50 pages so a backend that never says "last" can't keep it going forever
const MAX_PAGES = 50
const allPages = async <T>(load: (page: number) => Promise<PageDto<T>>, page = 0): Promise<T[]> => {
  const result = await load(page)
  const finished = isLastPage(result) || !result.content.length || page + 1 >= MAX_PAGES
  return finished ? result.content : [...result.content, ...(await allPages(load, page + 1))]
}

//runs each item in turn, starting the next only once the last has finished
const oneAtATime = <T>(items: T[], run: (item: T) => Promise<unknown>): Promise<void> =>
  items.reduce<Promise<void>>(
    (previous, item) =>
      previous.then(async () => {
        await run(item)
      }),
    Promise.resolve(),
  )

const optionalNumber = (value: string) => (value.trim() ? Number(value) : null)

//the PUT body: the whole editor state apart from the photos
const toUpdateRequest = (changes: RecipeChanges): UpdateRecipeRequest => ({
  title: changes.title,
  description: changes.description || null,
  timeToCook: changes.cookMinutes,
  preparationTime: changes.prepMinutes,
  portion: optionalNumber(changes.yield),
  isPublic: changes.isPublic,
  isDraft: changes.isDraft,
  steps: changes.instructions.map((step, index) => ({
    uuid: step.saved ? step.id : null,
    instruction: step.body,
    orderId: index + 1,
  })),
  ingredients: changes.ingredients.map((ingredient) => ({
    uuid: ingredient.saved ? ingredient.id : null,
    ingredientUuid: ingredient.ingredientId,
    measurement: ingredient.quantity,
    description: ingredient.note ?? null,
  })),
})

//photos can only be added to the end or deleted, so to put them in the form's order: keep the existing ones that
//are already in the right place at the front, delete the rest, then upload everything after that point in order
//(re-uploading any existing photo that moved)
const savePhotos = async (
  recipeId: string,
  gallery: NewRecipeImage[],
  current: RecipePhotoDto[],
) => {
  const existing = byOrder(current)
  let keep = 0
  while (
    keep < existing.length &&
    keep < gallery.length &&
    !gallery[keep]!.file &&
    gallery[keep]!.id === existing[keep]!.uuid
  ) {
    keep++
  }

  await oneAtATime(existing.slice(keep), (photo) => photoApi.deletePhoto(recipeId, photo.uuid))
  //one at a time on purpose: each new photo goes after the last one, so the order they finish in is their order
  await oneAtATime(gallery.slice(keep), (image) =>
    photoApi.addPhoto(recipeId, image.file ?? dataUrlToBlob(image.url)),
  )
}

//puts back what the backend can't store, so the page still shows what was just typed
const keepUnstored = (saved: Recipe, changes: RecipeChanges): Recipe => ({
  ...saved,
  instructions: saved.instructions.map((step, index) => ({
    ...step,
    title: changes.instructions[index]?.title ?? '',
  })),
  gallery: saved.gallery.map((image, index) => ({
    ...image,
    caption: changes.gallery[index]?.caption ?? '',
  })),
})

//the backend hides drafts and private recipes from everyone but the owner, so this only loads what they can see
export const getRecipe = (recipeId: string) =>
  friendly(() => loadRecipe(toApiId(recipeId)), { reading: true })

//every recipe the signed in user has written, drafts and private ones included. Only the top level fields are
//loaded, which is all the My recipes list shows
export const getMyRecipes = (userUuid: string) =>
  friendly(async () =>
    (await allPages((page) => recipeApi.getMyRecipes(page))).map((recipe) =>
      fromSummary(recipe, userUuid),
    ),
  )

const fromTile = (tile: RecipeTileDto): RecipeSummary => ({
  id: tile.uuid,
  ownerId: tile.authorUuid,
  title: tile.title,
  description: tile.description ?? '',
  imageUrl: tile.photo ? photoUrl(tile.photo, tile.photoType) : '',
  likes: tile.likesCount,
  favourites: tile.favouritesCount,
  liked: false,
  favourited: false,
})

//the home page tiles. The feed is public, but whether the viewer has liked each one, and how many comments it has,
//need an account, so those are only asked for when someone is signed in
export const getRecipeSummaries = (viewerUuid: string | null) =>
  friendly(async () => {
    const tiles = (await allPages((page) => guestApi.getTiles(page))).map(fromTile)
    if (!viewerUuid) return tiles
    return Promise.all(
      tiles.map(async (tile): Promise<RecipeSummary> => {
        //a failed lookup shouldn't stop the tile showing, it just keeps what the feed said
        const [reactions, comments] = await Promise.all([
          reactionApi.getReactions(tile.id).catch(() => null),
          commentApi
            .getComments(tile.id)
            .then(countComments)
            .catch(() => undefined),
        ])
        return {
          ...tile,
          comments,
          ...(reactions && {
            likes: reactions.likesCount,
            favourites: reactions.favouritesCount,
            liked: reactions.isLiked,
            favourited: reactions.isFavourited,
          }),
        }
      }),
    )
  })

//saves a new recipe for the first time: an empty draft first, then everything else into it
export const createRecipe = (changes: RecipeChanges) =>
  friendly(async () => {
    const created = await recipeApi.createDraft({
      title: changes.title,
      description: changes.description || null,
    })
    try {
      await recipeApi.updateRecipe(created.uuid, toUpdateRequest(changes))
      await savePhotos(created.uuid, changes.gallery, [])
    } catch (e) {
      const saved = await loadRecipe(created.uuid).catch(() => fromDetail(created))
      throw new PartialSaveError(
        `Your recipe was saved as a draft, but not all of it: ${errorMessage(e)} Please try saving again.`,
        keepUnstored(saved, { ...changes, gallery: [] }),
      )
    }
    return keepUnstored(await loadRecipe(created.uuid), changes)
  })

//the backend checks the signed in user owns the recipe (403 otherwise)
export const updateRecipe = (changes: RecipeChanges) =>
  friendly(async () => {
    const id = toApiId(changes.id)
    const updated = await recipeApi.updateRecipe(id, toUpdateRequest(changes))
    try {
      await savePhotos(id, changes.gallery, updated.photos)
    } catch (e) {
      //some photos may have changed and others not, so show what was really saved. That keeps the hero on the
      //same first photo as the recipe's tile, which the backend picks
      const saved = await loadRecipe(id).catch(() => fromDetail(updated))
      throw new PartialSaveError(
        `Your recipe was saved, but not all of its photos: ${errorMessage(e)} Please try again.`,
        keepUnstored(saved, { ...changes, gallery: [] }),
      )
    }
    return keepUnstored(await loadRecipe(id), changes)
  })

//deletes a recipe along with its steps, ingredients, photos, comments and reactions. Author only
export const deleteRecipe = (recipeId: string) =>
  friendly(() => recipeApi.deleteRecipe(toApiId(recipeId)))

//adds or removes the signed in user's like or favourite. active is what it should be afterwards
const setReaction = (kind: ReactionKind) => (recipeId: string, active: boolean) =>
  friendly(async () => {
    const id = toApiId(recipeId)
    if (active) await reactionApi.add(id, kind)
    else await reactionApi.remove(id, kind)
  })

//a recipe's like and favourite counts, and whether the signed in user has added either. Needs an account
export interface RecipeReactions {
  likes: number
  favourites: number
  liked: boolean
  favourited: boolean
}

export const getReactions = (recipeId: string) =>
  friendly(async (): Promise<RecipeReactions> => {
    const reactions = await reactionApi.getReactions(toApiId(recipeId))
    return {
      likes: reactions.likesCount,
      favourites: reactions.favouritesCount,
      liked: reactions.isLiked,
      favourited: reactions.isFavourited,
    }
  })

export const setLiked = setReaction('like')
export const setFavourited = setReaction('favourite')

//the catalogue name for an ingredient uuid, for showing a picked ingredient before it's saved
export const ingredientName = (ingredientId: string) => findIngredient(ingredientId)?.name ?? ''
