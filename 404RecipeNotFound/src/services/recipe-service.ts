//TODO: the backend isn't built yet. Like user-service.ts, setting VITE_API_URL in a .env.local file switches these
//functions over to the real endpoints, and leaving it unset uses the localStorage mock below.
//Expected API (all require the auth token as a Bearer header):
//  POST {VITE_API_URL}/api/recipes            body: multipart/form-data, same fields as PUT  ->  Recipe
//      only called when a new recipe is first saved (Save draft or Publish), nothing is stored before then.
//      The body's id is empty - the backend makes the id and sets ownerId to the signed in user, ignoring the body.
//  GET  {VITE_API_URL}/api/users/me/recipes   ->  Recipe[]  (every recipe the signed in user owns, drafts included)
//  GET  {VITE_API_URL}/api/recipes/:recipeId  ->  Recipe
//  PUT  {VITE_API_URL}/api/recipes/:recipeId  body: multipart/form-data
//      { recipe: Recipe as JSON, images: new gallery files, each named by the id of its gallery entry }  ->  Recipe
//The is_draft / is_public columns are sent as the isDraft / isPublic JSON fields, the same way as ownerId.
//The backend MUST check the signed in user owns the recipe before saving and answer 403 if not - the owner check
//in the frontend only hides the edit page, it can't stop someone calling the API directly. For the same reason,
//GET must answer 404 to anyone but the owner while a recipe is a draft or private.
//If the backend team picks different routes or field names, this file is the only place that needs to change.

import { readAsDataUrl } from '@/utils/read-as-data-url'

export interface RecipeIngredient {
  id: string
  //e.g. "200g", "2 tbsp" - kept as free text as recipes mix units a lot
  quantity: string
  name: string
}

export interface RecipeInstruction {
  id: string
  title: string
  body: string
}

export interface RecipeImage {
  id: string
  url: string
  caption: string
}

export interface Recipe {
  id: string
  //id of the user who created the recipe, compared against the signed in user to decide who can edit
  ownerId: string
  title: string
  description: string
  //e.g. "8 cookies"
  yield: string
  prepMinutes: number
  cookMinutes: number
  ingredients: RecipeIngredient[]
  instructions: RecipeInstruction[]
  gallery: RecipeImage[]
  //new recipes start as drafts, only the owner can see a draft until they publish it
  isDraft: boolean
  //private recipes are only ever shown to their owner, even once published
  isPublic: boolean
}

//a gallery image picked in the form that hasn't been uploaded yet, its url is a local preview until it's saved
export interface NewRecipeImage extends RecipeImage {
  file?: File
}

export interface RecipeChanges extends Omit<Recipe, 'gallery'> {
  gallery: NewRecipeImage[]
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

const API_URL = import.meta.env.VITE_API_URL as string | undefined

//try to pull an error message out of the response, otherwise fall back to a friendly one
const readError = async (response: Response) => {
  if (response.status === 403) return 'You can only edit recipes you own.'
  if (response.status === 404) return 'We could not find that recipe.'
  const data = await response.json().catch(() => null)
  return data?.message ?? 'Something went wrong, please try again.'
}

const authHeaders = (token: string | null): Record<string, string> =>
  token ? { Authorization: `Bearer ${token}` } : {}

const fetchRecipe = async (token: string | null, recipeId: string): Promise<Recipe> => {
  const response = await fetch(`${API_URL}/api/recipes/${encodeURIComponent(recipeId)}`, {
    headers: authHeaders(token),
  })
  if (!response.ok) throw new Error(await readError(response))
  return response.json()
}

const fetchMyRecipes = async (token: string): Promise<Recipe[]> => {
  const response = await fetch(`${API_URL}/api/users/me/recipes`, { headers: authHeaders(token) })
  if (!response.ok) throw new Error(await readError(response))
  return response.json()
}

const toFormData = (changes: RecipeChanges) => {
  const body = new FormData()
  const gallery = changes.gallery.map(({ id, url, caption, file }) => ({
    id,
    caption,
    //new images don't have a real url yet, the backend fills it in from the uploaded file with the same id
    url: file ? '' : url,
  }))
  body.append('recipe', JSON.stringify({ ...changes, gallery }))
  changes.gallery.forEach(({ id, file }) => {
    if (file) body.append('images', file, id)
  })
  return body
}

//no Content-Type header in these, the browser sets it (with the multipart boundary) for FormData
const postRecipe = async (token: string, changes: RecipeChanges): Promise<Recipe> => {
  const response = await fetch(`${API_URL}/api/recipes`, {
    method: 'POST',
    headers: authHeaders(token),
    body: toFormData(changes),
  })
  if (!response.ok) throw new Error(await readError(response))
  return response.json()
}

const putRecipe = async (token: string, changes: RecipeChanges): Promise<Recipe> => {
  const response = await fetch(`${API_URL}/api/recipes/${encodeURIComponent(changes.id)}`, {
    method: 'PUT',
    headers: authHeaders(token),
    body: toFormData(changes),
  })
  if (!response.ok) throw new Error(await readError(response))
  return response.json()
}

//---- mock, remove once the API is live ----

const MOCK_PREFIX = 'recipes.'
const mockKey = (recipeId: string) => `${MOCK_PREFIX}${recipeId}`
const mockDelay = () => new Promise((resolve) => setTimeout(resolve, 300))

//recipes saved before drafts existed don't have the flags, so treat them as published and public
const readMockRecipe = (raw: string): Recipe => ({
  isDraft: false,
  isPublic: true,
  ...JSON.parse(raw),
})

const writeMockRecipe = (recipe: Recipe) => {
  try {
    localStorage.setItem(mockKey(recipe.id), JSON.stringify(recipe))
  } catch {
    //localStorage only holds around 5MB, which a few photos can fill
    throw new Error(
      'Those images are too large to save without the backend, try fewer or smaller ones.',
    )
  }
}

//the id the mock sign in gives you (see auth/api.ts), so the sample recipes can be edited when signed in
const MOCK_SAMPLE_OWNER = 'mock-user'

//sample recipe so any recipe id the API doesn't know about (like the home page tiles) has something to show
const sampleRecipe = (recipeId: string): Recipe => ({
  id: recipeId,
  ownerId: MOCK_SAMPLE_OWNER,
  title: 'Chewy Chocolate Chip Cookies',
  description:
    'Crisp at the edges and soft in the middle. Browning the butter first gives these a deep, toffee-like flavour that keeps people coming back for one more.',
  yield: '8 cookies',
  prepMinutes: 20,
  cookMinutes: 12,
  ingredients: [
    { id: crypto.randomUUID(), quantity: '115g', name: 'Unsalted butter' },
    { id: crypto.randomUUID(), quantity: '100g', name: 'Light brown sugar' },
    { id: crypto.randomUUID(), quantity: '1', name: 'Egg' },
    { id: crypto.randomUUID(), quantity: '150g', name: 'Plain flour' },
    { id: crypto.randomUUID(), quantity: '120g', name: 'Dark chocolate chips' },
  ],
  instructions: [
    {
      id: crypto.randomUUID(),
      title: 'Brown the butter',
      body: 'Melt the butter in a pan over a medium heat until it smells nutty and turns golden. Leave it to cool for 10 minutes.',
    },
    {
      id: crypto.randomUUID(),
      title: 'Mix the dough',
      body: 'Whisk the sugar and egg into the butter, then fold in the flour and chocolate chips until just combined.',
    },
    {
      id: crypto.randomUUID(),
      title: 'Bake',
      body: 'Roll into 8 balls, space them out on a lined tray and bake at 180°C for 10-12 minutes.',
    },
  ],
  gallery: [],
  isDraft: false,
  isPublic: true,
})

const mockGetRecipe = async (viewerId: string | null, recipeId: string): Promise<Recipe> => {
  await mockDelay()
  const stored = localStorage.getItem(mockKey(recipeId))
  if (!stored) return sampleRecipe(recipeId)

  const recipe = readMockRecipe(stored)
  //pretend to be the backend hiding drafts and private recipes from everyone but the owner
  if ((recipe.isDraft || !recipe.isPublic) && recipe.ownerId !== viewerId) {
    throw new Error('We could not find that recipe.')
  }
  return recipe
}

const mockGetMyRecipes = async (userId: string): Promise<Recipe[]> => {
  await mockDelay()
  const recipes: Recipe[] = []
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i)
    const raw = key?.startsWith(MOCK_PREFIX) ? localStorage.getItem(key) : null
    if (!raw) continue
    const recipe = readMockRecipe(raw)
    if (recipe.ownerId === userId) recipes.push(recipe)
  }
  return recipes
}

//the gallery pictures are turned into data URLs so they can be kept in localStorage instead of on a server
const mockSave = async (changes: RecipeChanges): Promise<Recipe> => {
  const gallery = await Promise.all(
    changes.gallery.map(async ({ id, url, caption, file }) => ({
      id,
      caption,
      url: file ? await readAsDataUrl(file) : url,
    })),
  )
  const saved: Recipe = { ...changes, gallery }
  writeMockRecipe(saved)
  return saved
}

const mockCreateRecipe = async (userId: string, changes: RecipeChanges): Promise<Recipe> => {
  await mockDelay()
  //pretend to be the backend picking the id and the owner
  return mockSave({ ...changes, id: crypto.randomUUID(), ownerId: userId })
}

const mockUpdateRecipe = async (userId: string, changes: RecipeChanges): Promise<Recipe> => {
  await mockDelay()
  //pretend to be the backend owner check
  if (changes.ownerId !== userId) throw new Error('You can only edit recipes you own.')
  return mockSave(changes)
}

//viewerId is only used by the mock, the real API works out who is signed in from the token
export const getRecipe = (token: string | null, viewerId: string | null, recipeId: string) =>
  API_URL ? fetchRecipe(token, recipeId) : mockGetRecipe(viewerId, recipeId)

//userId is only used by the mock, the real API works out who is signed in from the token
export const getMyRecipes = (token: string, userId: string) =>
  API_URL ? fetchMyRecipes(token) : mockGetMyRecipes(userId)

//saves a new recipe for the first time (as a draft or already published), userId is only used by the mock
export const createRecipe = (token: string, userId: string, changes: RecipeChanges) =>
  API_URL ? postRecipe(token, changes) : mockCreateRecipe(userId, changes)

//userId is only used by the mock, the real API works out who is signed in from the token
export const updateRecipe = (token: string, userId: string, changes: RecipeChanges) =>
  API_URL ? putRecipe(token, changes) : mockUpdateRecipe(userId, changes)
