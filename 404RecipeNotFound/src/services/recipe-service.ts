//Recipes, through the /recipe endpoints (see src/auth/api/recipes.ts and the recipe-*.ts files beside it).
//Steps and ingredients are saved with the recipe, photos are uploaded and deleted one at a time afterwards.
//
//The backend has nowhere to keep step titles and photo captions. Those stay on the page after saving but aren't
//stored, so they're gone after a reload.
import * as api from '@/auth/api'
import { ApiError } from '@/auth/api'
import { getToken } from '@/auth/token'
import { findIngredient } from '@/data/ingredients'
import { toDataUrl } from '@/utils/base64-image'
import { dataUrlToBlob } from '@/utils/data-url-to-blob'

export const MAX_PHOTOS = 10

export interface RecipeIngredient {
  id: string
  //e.g. "200g", "2 tbsp"
  quantity: string
  //has to be one of the ingredients in src/data/ingredients.ts
  name: string
}

export interface RecipeInstruction {
  id: string
  //not stored by the backend yet
  title: string
  body: string
}

export interface RecipeImage {
  id: string
  url: string
  //not stored by the backend yet
  caption: string
}

export interface Recipe {
  //the backend's uuid, empty for a new recipe that hasn't been saved
  id: string
  //the id of whoever wrote it, compared against the signed in user to decide who can edit
  ownerId: string
  title: string
  description: string
  //how many it makes, a whole number as text or empty if it's not been filled in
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

//a row on the My recipes page
export interface RecipeListItem {
  id: string
  title: string
  isDraft: boolean
  isPublic: boolean
  //false for someone else's recipe that's one of their favourites, which they can't edit
  isOwner: boolean
  isFavourited: boolean
  //ISO date string
  updatedAt: string
}

//the filters on the My recipes page
export type RecipeFilter = 'all' | 'drafts' | 'published' | 'private' | 'favourites'

//a recipe tile on the home page
export interface RecipeSummary {
  id: string
  ownerId: string
  title: string
  description: string
  //the recipe's first photo, if it has any
  imageUrl?: string
  likes: number
  favourites: number
  comments: number
  //whether the signed in user has liked or favourited it
  liked: boolean
  favourited: boolean
}

//thrown when a recipe was stored but not all of it (a photo failed to upload...), so the page can carry on from what
//was saved instead of starting again
export class PartialSaveError extends Error {
  constructor(
    message: string,
    public readonly recipe: Recipe,
  ) {
    super(message)
  }
}

//thrown when the backend won't show a recipe to someone who isn't signed in
export class SignInNeededError extends Error {}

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

const errorMessage = (e: unknown, forbidden: string): string => {
  if (e instanceof ApiError) {
    if (e.status === 401) return 'You need to be signed in to do that.'
    if (e.status === 403) return forbidden
    if (e.status === 404) return NOT_FOUND
    if (e.status === 413) return 'One of your photos is too large.'
    //the backend's message says what was wrong, e.g. "A published recipe needs a yield"
    if (e.status === 400 || e.status === 409) return e.message
    return 'Something went wrong, please try again.'
  }
  return e instanceof Error ? e.message : 'Something went wrong, please try again.'
}

//forbidden is what to say for a 403, which means something different for each action
const friendly = async <T>(forbidden: string, action: () => Promise<T>): Promise<T> => {
  try {
    return await action()
  } catch (e) {
    if (e instanceof PartialSaveError || e instanceof SignInNeededError) throw e
    throw new Error(errorMessage(e, forbidden))
  }
}

const byOrder = <T extends { orderId: number }>(rows: T[]) =>
  [...rows].sort((a, b) => a.orderId - b.orderId)

const fromApi = (recipe: api.ApiRecipe): Recipe => ({
  id: recipe.uuid,
  ownerId: recipe.authorUuid,
  title: recipe.title,
  description: recipe.description ?? '',
  yield: recipe.yield === null ? '' : String(recipe.yield),
  prepMinutes: recipe.preparationTime ?? 0,
  cookMinutes: recipe.timeToCook ?? 0,
  instructions: byOrder(recipe.steps).map((step) => ({
    id: step.uuid,
    title: '',
    body: step.instruction,
  })),
  ingredients: recipe.ingredients.map((ingredient) => ({
    id: ingredient.uuid,
    quantity: ingredient.measurement,
    name: ingredient.ingredientName,
  })),
  gallery: byOrder(recipe.photos).map((photo) => ({
    id: photo.uuid,
    url: toDataUrl(photo.imageData),
    caption: '',
  })),
  isDraft: recipe.isDraft,
  isPublic: recipe.isPublic,
})

const toInput = (changes: RecipeChanges): api.RecipeInput => ({
  title: changes.title,
  description: changes.description || null,
  timeToCook: changes.cookMinutes,
  preparationTime: changes.prepMinutes,
  yield: changes.yield ? Number(changes.yield) : null,
  isPublic: changes.isPublic,
  isDraft: changes.isDraft,
  steps: changes.instructions.map((step, index) => ({
    instruction: step.body,
    orderId: index + 1,
  })),
  ingredients: changes.ingredients.map(({ name, quantity }) => {
    const ingredient = findIngredient(name)
    if (!ingredient) throw new Error(`"${name}" is not in our list of ingredients.`)
    return { ingredientUuid: ingredient.uuid, measurement: quantity }
  }),
})

//new photos always go on the end, so this keeps every saved photo it can from the start of the gallery and uploads
//the rest again in order. Old ones are only deleted once their replacements are up, unless there's no room
const savePhotos = async (recipeId: string, wanted: NewRecipeImage[], saved: RecipeImage[]) => {
  const unwanted = [...saved]
  let kept = 0
  let from = 0
  for (const image of wanted) {
    const index = image.file ? -1 : unwanted.findIndex((s, i) => i >= from && s.id === image.id)
    if (index === -1) break
    unwanted.splice(index, 1)
    from = index
    kept++
  }

  let count = saved.length
  const removeOld = async () => {
    const old = unwanted.shift()
    if (!old) return
    await api.deleteRecipePhoto(recipeId, old.id)
    count--
  }

  for (const image of wanted.slice(kept)) {
    if (count >= MAX_PHOTOS) await removeOld()
    await api.addRecipePhoto(recipeId, image.file ?? dataUrlToBlob(image.url))
    count++
  }
  while (unwanted.length) await removeOld()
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

const NOT_YOURS = 'You can only edit recipes you own.'

//drafts and private recipes only load for their owner
export const getRecipe = (recipeId: string) =>
  friendly(NOT_FOUND, async () => {
    try {
      return fromApi(await api.getRecipe(recipeId))
    } catch (e) {
      //an id that isn't a uuid, like a link from before recipes had them
      if (e instanceof ApiError && e.status === 400) throw new Error(NOT_FOUND)
      if (e instanceof ApiError && (e.status === 401 || e.status === 403) && !getToken()) {
        throw new SignInNeededError('Sign in to see this recipe.')
      }
      throw e
    }
  })

//what each filter on the My recipes page asks for. Only favourites includes other people's recipes
const FILTERS: Record<RecipeFilter, api.MyRecipeFilters> = {
  all: { belongsToYou: true },
  drafts: { belongsToYou: true, isDraft: true },
  published: { belongsToYou: true, isDraft: false },
  private: { belongsToYou: true, isPublic: false },
  favourites: { favourited: true },
}

//most recently edited first
export const getMyRecipes = async (filter: RecipeFilter): Promise<RecipeListItem[]> => {
  try {
    return (await api.getMyRecipes(FILTERS[filter])).map((recipe) => ({
      id: recipe.uuid,
      title: recipe.title,
      isDraft: recipe.isDraft,
      isPublic: recipe.isPublic,
      isOwner: recipe.belongsToYou,
      isFavourited: recipe.isFavourited,
      updatedAt: recipe.updatedAt,
    }))
  } catch (e) {
    const signedOut = e instanceof ApiError && (e.status === 401 || e.status === 403)
    throw new Error(
      signedOut
        ? 'You need to be signed in to do that.'
        : 'Your recipes could not be loaded, please try again later.',
    )
  }
}

//the home page tiles. Only signed in users can have liked something
export const getRecipeSummaries = (signedIn: boolean) =>
  friendly('Sign in to see the recipes people have shared.', async () =>
    Promise.all(
      (await api.getRecipeTiles()).map(async (tile): Promise<RecipeSummary> => {
        //a failed count shouldn't stop the tile showing
        const [comments, reactions] = await Promise.all([
          api.getRecipeComments(tile.uuid).catch(() => []),
          signedIn ? api.getRecipeReactions(tile.uuid).catch(() => null) : null,
        ])
        return {
          id: tile.uuid,
          ownerId: tile.authorUuid,
          title: tile.title,
          description: tile.description ?? '',
          imageUrl: tile.photo ? toDataUrl(tile.photo) : undefined,
          comments: comments.reduce((total, comment) => total + 1 + comment.replies.length, 0),
          likes: tile.likesCount,
          favourites: tile.favouritesCount,
          liked: reactions?.isLiked ?? false,
          favourited: reactions?.isFavourited ?? false,
        }
      }),
    ),
  )

const save = async (recipeId: string, input: api.RecipeInput, changes: RecipeChanges) => {
  const saved = fromApi(await api.updateRecipe(recipeId, input))
  try {
    await savePhotos(recipeId, changes.gallery, saved.gallery)
    return keepUnstored(fromApi(await api.getRecipe(recipeId)), changes)
  } catch (e) {
    throw new PartialSaveError(
      `Your recipe was saved, but not all of its photos: ${errorMessage(e, NOT_YOURS)} Please try saving again.`,
      keepUnstored(await api.getRecipe(recipeId).then(fromApi, () => saved), changes),
    )
  }
}

//saves a new recipe for the first time. The backend makes an empty draft, then the rest is saved like any other change
export const createRecipe = (changes: RecipeChanges) =>
  friendly(NOT_YOURS, async () => {
    //worked out first, so a problem with the ingredients doesn't leave an empty draft behind
    const input = toInput(changes)
    const created = fromApi(await api.createRecipeDraft({ title: changes.title }))
    try {
      return await save(created.id, input, changes)
    } catch (e) {
      if (e instanceof PartialSaveError) throw e
      throw new PartialSaveError(
        `Only the title of your recipe was saved: ${errorMessage(e, NOT_YOURS)} Please try saving again.`,
        created,
      )
    }
  })

//the backend checks the signed in user owns the recipe (403 otherwise)
export const updateRecipe = (changes: RecipeChanges) =>
  friendly(NOT_YOURS, async () => save(changes.id, toInput(changes), changes))

const setReaction = (recipeId: string, type: api.ReactionType, active: boolean) =>
  friendly(NOT_FOUND, async () => {
    if (active) await api.addRecipeReaction(recipeId, type)
    else await api.deleteRecipeReaction(recipeId, type)
  })

export const setLiked = (recipeId: string, liked: boolean) => setReaction(recipeId, 'like', liked)

export const setFavourited = (recipeId: string, favourited: boolean) =>
  setReaction(recipeId, 'favourite', favourited)
