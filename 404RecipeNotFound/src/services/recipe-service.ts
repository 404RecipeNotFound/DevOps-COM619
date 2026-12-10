//Recipes, through the /recipe/recipes endpoints (see src/auth/api/recipes.ts and the recipe-*.ts files beside it).
//A recipe on the page is put together from the recipe itself plus its steps, ingredient links and photos,
//and saving it writes each of those back.
//
//The backend has nowhere to keep a few things the editor lets you fill in: whether it's a draft, the yield,
//ingredient quantities, step titles and photo captions. Those stay on the page after saving but aren't stored,
//so they're gone after a reload.
import * as api from '@/auth/api'
import { ApiError } from '@/auth/api'
import { toBase64, toDataUrl } from '@/utils/base64-image'

export interface RecipeIngredient {
  id: string
  //e.g. "200g", "2 tbsp" - not stored by the backend yet
  quantity: string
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
  //the backend's numeric id as a string, empty for a new recipe that hasn't been saved
  id: string
  //the profile id of whoever wrote it, compared against the signed in user to decide who can edit
  ownerId: string
  title: string
  description: string
  //e.g. "8 cookies" - not stored by the backend yet
  yield: string
  prepMinutes: number
  cookMinutes: number
  ingredients: RecipeIngredient[]
  instructions: RecipeInstruction[]
  gallery: RecipeImage[]
  //not stored by the backend yet, every recipe loaded from it counts as published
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
  isPublic: boolean
  likes: number
  comments: number
  //whether the signed in user has reacted to it
  liked: boolean
}

//thrown when a new recipe was created but something after that (steps, photos...) failed, so the page can
//carry on from the saved recipe instead of creating it again
export class PartialSaveError extends Error {
  constructor(
    message: string,
    public readonly recipe: Recipe,
  ) {
    super(message)
  }
}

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

const errorMessage = (e: unknown): string => {
  if (e instanceof ApiError) {
    if (e.status === 401) return 'You need to be signed in to do that.'
    if (e.status === 403) return 'You can only edit recipes you own.'
    if (e.status === 404) return NOT_FOUND
    if (e.status === 409) return 'Please set up your profile before writing recipes.'
    if (e.status === 400) return 'Please check your recipe, something in it was not accepted.'
  }
  return e instanceof Error ? e.message : 'Something went wrong, please try again.'
}

const friendly = async <T>(action: () => Promise<T>): Promise<T> => {
  try {
    return await action()
  } catch (e) {
    if (e instanceof PartialSaveError) throw e
    throw new Error(errorMessage(e))
  }
}

const toApiId = (recipeId: string) => {
  const id = Number(recipeId)
  if (!Number.isInteger(id) || id < 1) throw new Error(NOT_FOUND)
  return id
}

const byOrder = <T extends { order_id: number }>(rows: T[]) =>
  [...rows].sort((a, b) => a.order_id - b.order_id)

const fromApi = (
  recipe: api.ApiRecipe,
  steps: api.ApiRecipeStep[] = [],
  ingredients: api.ApiRecipeIngredient[] = [],
  photos: api.ApiRecipePhoto[] = [],
): Recipe => ({
  id: String(recipe.id),
  ownerId: String(recipe.created_by_profile_id),
  title: recipe.title,
  description: recipe.description ?? '',
  yield: '',
  prepMinutes: recipe.preparation_time ?? 0,
  cookMinutes: recipe.time_to_cook ?? 0,
  instructions: byOrder(steps).map((step) => ({
    id: String(step.id),
    title: '',
    body: step.instruction,
  })),
  ingredients: ingredients.map((ingredient) => ({
    id: String(ingredient.ingredient_id),
    quantity: '',
    name: ingredient.name,
  })),
  gallery: byOrder(photos).map((photo) => ({
    id: String(photo.id),
    url: toDataUrl(photo.image_data),
    caption: '',
  })),
  isDraft: false,
  isPublic: recipe.is_public,
})

const loadRecipe = async (id: number): Promise<Recipe> => {
  const [recipe, steps, ingredients, photos] = await Promise.all([
    api.getRecipe(id),
    api.getRecipeSteps(id),
    api.getRecipeIngredients(id),
    api.getRecipePhotos(id),
  ])
  return fromApi(recipe, steps, ingredients, photos)
}

const toInput = (changes: RecipeChanges): api.RecipeInput => ({
  title: changes.title,
  ...(changes.description && { description: changes.description }),
  timeToCook: changes.cookMinutes,
  preparationTime: changes.prepMinutes,
  isPublic: changes.isPublic,
})

const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()
const sameList = <T>(a: T[], b: T[]) => a.length === b.length && a.every((item, i) => item === b[i])

//steps are rewritten in order whenever any of them change, as order_id has to stay unique while moving them
const saveSteps = async (
  recipeId: number,
  changes: RecipeChanges,
  current: api.ApiRecipeStep[],
) => {
  const wanted = changes.instructions.map((step) => step.body)
  const existing = byOrder(current)
  if (
    sameList(
      wanted,
      existing.map((step) => step.instruction),
    )
  )
    return

  //each step carries its own orderId, so they don't need to be sent one at a time. The old ones are all gone
  //before any new ones go in
  await Promise.all(existing.map((step) => api.deleteRecipeStep(recipeId, step.id)))
  await Promise.all(
    wanted.map((instruction, index) =>
      api.addRecipeStep(recipeId, { instruction, orderId: index + 1 }),
    ),
  )
}

//ingredients come from the shared catalogue, so each name is matched to an existing one or added to it,
//then linked to the recipe in the same order as the form
const saveIngredients = async (
  recipeId: number,
  changes: RecipeChanges,
  current: api.ApiRecipeIngredient[],
) => {
  //a recipe can only link an ingredient once
  const names = changes.ingredients
    .map((ingredient) => ingredient.name)
    .filter((name, index, all) => all.findIndex((other) => sameName(other, name)) === index)
  const currentIds = current.map((ingredient) => ingredient.ingredient_id)
  if (
    sameList(
      names.map((n) => n.toLowerCase()),
      current.map((i) => i.name.toLowerCase()),
    )
  )
    return

  const catalogue = names.length ? await api.getIngredients() : []
  //Promise.all keeps the ids in the same order as names, whichever request finishes first
  const wantedIds = await Promise.all(
    names.map(async (name) => {
      const found = catalogue.find((ingredient) => sameName(ingredient.name, name))
      return found ? found.id : (await api.addIngredient({ name })).id
    }),
  )

  await Promise.all(currentIds.map((id) => api.deleteRecipeIngredient(recipeId, id)))
  //one at a time on purpose: a recipe's ingredients have no order field, they come back in the order they were
  //linked, so sending these all at once could shuffle them. Each link waits for the one before it
  await wantedIds.reduce<Promise<unknown>>(
    (previous, id) => previous.then(() => api.addRecipeIngredient(recipeId, id)),
    Promise.resolve(),
  )
}

//photos are re-uploaded in order whenever one is added, removed, replaced or moved
const savePhotos = async (
  recipeId: number,
  changes: RecipeChanges,
  current: api.ApiRecipePhoto[],
) => {
  const existing = byOrder(current)
  const unchanged =
    changes.gallery.every((image) => !image.file) &&
    sameList(
      changes.gallery.map((image) => image.id),
      existing.map((photo) => String(photo.id)),
    )
  if (unchanged) return

  //each photo carries its own orderId, so like the steps they can go at once, old ones out before new ones in
  await Promise.all(existing.map((photo) => api.deleteRecipePhoto(recipeId, photo.id)))
  await Promise.all(
    changes.gallery.map((image, index) =>
      api.addRecipePhoto(recipeId, { imageData: toBase64(image.url), orderId: index + 1 }),
    ),
  )
}

const saveChildren = async (
  recipeId: number,
  changes: RecipeChanges,
  current: {
    steps: api.ApiRecipeStep[]
    ingredients: api.ApiRecipeIngredient[]
    photos: api.ApiRecipePhoto[]
  },
) => {
  await saveSteps(recipeId, changes, current.steps)
  await saveIngredients(recipeId, changes, current.ingredients)
  await savePhotos(recipeId, changes, current.photos)
}

//puts back what the backend can't store, so the page still shows what was just typed
const keepUnstored = (saved: Recipe, changes: RecipeChanges): Recipe => ({
  ...saved,
  isDraft: changes.isDraft,
  yield: changes.yield,
  instructions: saved.instructions.map((step, index) => ({
    ...step,
    title: changes.instructions[index]?.title ?? '',
  })),
  ingredients: saved.ingredients.map((ingredient) => ({
    ...ingredient,
    quantity: changes.ingredients.find((c) => sameName(c.name, ingredient.name))?.quantity ?? '',
  })),
  gallery: saved.gallery.map((image, index) => ({
    ...image,
    caption: changes.gallery[index]?.caption ?? '',
  })),
})

//the backend hides private recipes from everyone but the owner (404), so this only ever loads what they can see
export const getRecipe = (recipeId: string) => friendly(() => loadRecipe(toApiId(recipeId)))

//every recipe the signed in user has written, private ones included. Only the top level fields are loaded,
//which is all the My recipes list shows
export const getMyRecipes = (profileId: number) =>
  friendly(async () =>
    (await api.getRecipes())
      .filter((recipe) => recipe.created_by_profile_id === profileId)
      .map((recipe) => fromApi(recipe)),
  )

//the home page tiles, with how many comments and reactions each has
export const getRecipeSummaries = (viewerProfileId: number | null) =>
  friendly(async () => {
    const recipes = await api.getRecipes()
    return Promise.all(
      recipes.map(async (recipe): Promise<RecipeSummary> => {
        //a failed count shouldn't stop the tile showing
        const [comments, reactions] = await Promise.all([
          api.getRecipeComments(recipe.id).catch(() => []),
          api.getRecipeReactions(recipe.id).catch(() => []),
        ])
        return {
          id: String(recipe.id),
          ownerId: String(recipe.created_by_profile_id),
          title: recipe.title,
          description: recipe.description ?? '',
          isPublic: recipe.is_public,
          comments: comments.length,
          likes: reactions.length,
          liked: reactions.some((reaction) => reaction.profile_id === viewerProfileId),
        }
      }),
    )
  })

//saves a new recipe for the first time
export const createRecipe = (changes: RecipeChanges) =>
  friendly(async () => {
    const created = await api.addRecipe(toInput(changes))
    try {
      await saveChildren(created.id, changes, { steps: [], ingredients: [], photos: [] })
    } catch (e) {
      const saved = await loadRecipe(created.id).catch(() => fromApi(created))
      throw new PartialSaveError(
        `Your recipe was saved, but not all of it: ${errorMessage(e)} Please try saving again.`,
        keepUnstored(saved, changes),
      )
    }
    return keepUnstored(await loadRecipe(created.id), changes)
  })

//the backend checks the signed in user owns the recipe (403 otherwise)
export const updateRecipe = (changes: RecipeChanges) =>
  friendly(async () => {
    const id = toApiId(changes.id)
    await api.updateRecipe(id, toInput(changes))
    const [steps, ingredients, photos] = await Promise.all([
      api.getRecipeSteps(id),
      api.getRecipeIngredients(id),
      api.getRecipePhotos(id),
    ])
    await saveChildren(id, changes, { steps, ingredients, photos })
    return keepUnstored(await loadRecipe(id), changes)
  })

let likeReaction: Promise<api.ApiReaction | undefined> | null = null

//likes are the "like" reaction type, which an admin has to add to the catalogue first.
//liked says whether they've already reacted, which flips it
export const setLiked = (recipeId: string, liked: boolean) =>
  friendly(async () => {
    const id = toApiId(recipeId)
    if (!liked) {
      await api.deleteRecipeReaction(id)
      return
    }
    likeReaction ??= api
      .getReactions()
      .then((reactions) => reactions.find((reaction) => sameName(reaction.name, 'like')))
    const reaction = await likeReaction
    if (!reaction) {
      likeReaction = null
      throw new Error('Likes are not available yet.')
    }
    await api.addRecipeReaction(id, reaction.id)
  })
