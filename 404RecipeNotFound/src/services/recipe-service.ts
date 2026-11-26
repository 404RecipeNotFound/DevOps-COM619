//TODO: the backend isn't built yet. Like user-service.ts, setting VITE_API_URL in a .env.local file switches these
//functions over to the real endpoints, and leaving it unset uses the localStorage mock below.
//Expected API (both require the auth token as a Bearer header):
//  GET {VITE_API_URL}/api/recipes/:recipeId  ->  Recipe
//  PUT {VITE_API_URL}/api/recipes/:recipeId  body: multipart/form-data
//      { recipe: Recipe as JSON, images: new gallery files, each named by the id of its gallery entry }  ->  Recipe
//The backend MUST check the signed in user owns the recipe before saving and answer 403 if not - the owner check
//in the frontend only hides the edit page, it can't stop someone calling the API directly.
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
}

//a gallery image picked in the form that hasn't been uploaded yet, its url is a local preview until it's saved
export interface NewRecipeImage extends RecipeImage {
  file?: File
}

export interface RecipeChanges extends Omit<Recipe, 'gallery'> {
  gallery: NewRecipeImage[]
}

const API_URL = import.meta.env.VITE_API_URL as string | undefined

//try to pull an error message out of the response, otherwise fall back to a friendly one
const readError = async (response: Response) => {
  if (response.status === 403) return 'You can only edit recipes you own.'
  if (response.status === 404) return 'We could not find that recipe.'
  const data = await response.json().catch(() => null)
  return data?.message ?? 'Something went wrong, please try again.'
}

const fetchRecipe = async (token: string | null, recipeId: string): Promise<Recipe> => {
  const response = await fetch(`${API_URL}/api/recipes/${encodeURIComponent(recipeId)}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })
  if (!response.ok) throw new Error(await readError(response))
  return response.json()
}

const putRecipe = async (token: string, changes: RecipeChanges): Promise<Recipe> => {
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

  //no Content-Type header here, the browser sets it (with the multipart boundary) for FormData
  const response = await fetch(`${API_URL}/api/recipes/${encodeURIComponent(changes.id)}`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${token}` },
    body,
  })
  if (!response.ok) throw new Error(await readError(response))
  return response.json()
}

//---- mock, remove once the API is live ----

const mockKey = (recipeId: string) => `recipes.${recipeId}`
const mockDelay = () => new Promise((resolve) => setTimeout(resolve, 300))

//sample recipe so the page has something to show, it belongs to whoever's id is in the URL so it can be edited
const sampleRecipe = (ownerId: string, recipeId: string): Recipe => ({
  id: recipeId,
  ownerId,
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
})

const mockGetRecipe = async (ownerId: string, recipeId: string): Promise<Recipe> => {
  await mockDelay()
  const stored = localStorage.getItem(mockKey(recipeId))
  return stored ? JSON.parse(stored) : sampleRecipe(ownerId, recipeId)
}

const mockUpdateRecipe = async (userId: string, changes: RecipeChanges): Promise<Recipe> => {
  await mockDelay()
  //pretend to be the backend owner check
  if (changes.ownerId !== userId) throw new Error('You can only edit recipes you own.')

  const gallery = await Promise.all(
    changes.gallery.map(async ({ id, url, caption, file }) => ({
      id,
      caption,
      url: file ? await readAsDataUrl(file) : url,
    })),
  )
  const saved: Recipe = { ...changes, gallery }

  try {
    localStorage.setItem(mockKey(saved.id), JSON.stringify(saved))
  } catch {
    //localStorage only holds around 5MB, which a few photos can fill
    throw new Error(
      'Those images are too large to save without the backend, try fewer or smaller ones.',
    )
  }
  return saved
}

//ownerId is only used by the mock, the real API knows who owns the recipe
export const getRecipe = (token: string | null, ownerId: string, recipeId: string) =>
  API_URL ? fetchRecipe(token, recipeId) : mockGetRecipe(ownerId, recipeId)

//userId is only used by the mock, the real API works out who is signed in from the token
export const updateRecipe = (token: string, userId: string, changes: RecipeChanges) =>
  API_URL ? putRecipe(token, changes) : mockUpdateRecipe(userId, changes)
