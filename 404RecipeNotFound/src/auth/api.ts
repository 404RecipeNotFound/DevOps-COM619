import type { AuthCredentials, AuthResponse, RegisterDetails } from './types'

const API_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ?? ''
export const USE_MOCK_AUTH = import.meta.env.VITE_USE_MOCK_AUTH === 'true'

interface LoginRequest {
  username: string
  password: string
}

interface SignupRequest extends LoginRequest {
  emailAddress: string
}

export const getCsrfToken = async (): Promise<string> => {
  const response = await fetch(`${API_URL}/recipe/csrf`, {
    credentials: 'same-origin',
  })

  if (!response.ok) {
    throw new Error('Could not prepare a secure request. Please try again.')
  }

  const data = (await response.json()) as { token?: string }
  if (!data.token) {
    throw new Error('The server did not provide a CSRF token.')
  }
  return data.token
}

const requestError = (status: number, operation: 'login' | 'register' | 'logout'): Error => {
  if (status === 401 && operation === 'login') {
    return new Error('Username or password is incorrect.')
  }
  if (status === 409 && operation === 'register') {
    return new Error('That username or email is already in use.')
  }
  if (status === 400 && operation === 'register') {
    return new Error(
      'Please check your username, email, and password. Passwords must be 8–25 characters and include uppercase, lowercase, and a number.',
    )
  }
  return new Error('Something went wrong, please try again.')
}

export const postAuth = async (
  path: '/recipe/login' | '/recipe/signup' | '/recipe/logout',
  body?: LoginRequest | SignupRequest,
): Promise<void> => {
  const csrfToken = await getCsrfToken()
  const response = await fetch(`${API_URL}${path}`, {
    method: 'POST',
    credentials: 'same-origin',
    headers: {
      ...(body && { 'Content-Type': 'application/json' }),
      'X-XSRF-TOKEN': csrfToken,
    },
    ...(body && { body: JSON.stringify(body) }),
  })

  if (!response.ok) {
    const operation = path.endsWith('/login')
      ? 'login'
      : path.endsWith('/signup')
        ? 'register'
        : 'logout'
    throw requestError(response.status, operation)
  }
}

export const mockAuth = async (
  credentials: AuthCredentials | RegisterDetails,
): Promise<AuthResponse> => {
  await new Promise((resolve) => setTimeout(resolve, 500))
  return {
    user: {
      id: 'mock-user',
      username: 'username' in credentials ? credentials.username : undefined,
      email: 'email' in credentials ? credentials.email : credentials.username,
      createdAt: new Date().toISOString(),
    },
  }
}

export const getCurrentUser = async (): Promise<AuthResponse['user'] | null> => {
  const response = await fetch(`${API_URL}/recipe/me`, {
    credentials: 'same-origin',
  })

  if (response.status === 401) return null
  if (!response.ok) {
    throw new Error('Could not check your sign-in status. Please try again.')
  }

  const data = (await response.json()) as {
    username?: string
    email?: string
    profileId?: number | null
  }
  if (!data.username || !data.email) {
    throw new Error('The server returned an invalid user profile.')
  }

  return {
    id: data.username,
    username: data.username,
    ...(data.profileId !== undefined && { profileId: data.profileId }),
    email: data.email,
  }
}

export const logoutFromApi = async (): Promise<void> => {
  await postAuth('/recipe/logout')
}

export interface ApiRow {
  id: number
  uuid: string
}

export interface Ingredient extends ApiRow {
  name: string
  description: string | null
}

export interface Recipe extends ApiRow {
  created_by_profile_id: number
  title: string
  description: string | null
  time_to_cook: number | null
  preparation_time: number | null
  is_public: boolean
  created_at: string
}

export interface RecipeStep extends ApiRow {
  recipe_id: number
  instruction: string
  order_id: number
}

export interface RecipeIngredient extends ApiRow {
  ingredient_id: number
  ingredient_uuid: string
  name: string
  description: string | null
}

export interface RecipePhoto extends ApiRow {
  recipe_id: number
  image_data: string
  order_id: number
  created_at: string
}

export interface RecipeComment extends ApiRow {
  recipe_id: number
  created_by_profile_id: number
  value: string
  is_pinned: boolean
  created_at: string
  last_modified: string
}

export interface Profile extends ApiRow {
  first_name: string
  surname: string
  profile_picture_thumbnail: string | null
  created_at: string
}

export interface PreferenceType extends ApiRow {
  name: string
  description: string | null
}

export interface PreferenceValue extends ApiRow {
  type_id: number
  value: string
}

export interface Reaction extends ApiRow {
  name: string
  description: string | null
  weighting: number
}

export interface RecipeReaction extends ApiRow {
  recipe_id: number
  profile_id: number
  reaction_id: number
  name: string
  weighting: number
}

const requestData = async <T>(
  path: string,
  method: 'GET' | 'POST' | 'PUT' | 'DELETE',
  body?: Record<string, unknown>,
): Promise<T> => {
  const csrfToken = method === 'GET' ? undefined : await getCsrfToken()
  const response = await fetch(`${API_URL}${path}`, {
    method,
    credentials: 'same-origin',
    headers: {
      ...(body && { 'Content-Type': 'application/json' }),
      ...(csrfToken && { 'X-XSRF-TOKEN': csrfToken }),
    },
    ...(body && { body: JSON.stringify(body) }),
  })

  if (!response.ok) {
    throw new Error(`Request failed (${response.status}). Please try again.`)
  }
  if (response.status === 204) return undefined as T
  return (await response.json()) as T
}

export const getIngredients = (): Promise<Ingredient[]> =>
  requestData('/recipe/ingredients', 'GET')

export const addIngredient = (ingredient: {
  name: string
  description?: string
}): Promise<Ingredient> => requestData('/recipe/ingredients', 'POST', ingredient)

export const updateIngredient = (
  ingredientId: number,
  ingredient: { name: string; description?: string },
): Promise<Ingredient> => requestData(`/recipe/ingredients/${ingredientId}`, 'PUT', ingredient)

export const deleteIngredient = (ingredientId: number): Promise<void> =>
  requestData(`/recipe/ingredients/${ingredientId}`, 'DELETE')

export const getRecipes = (): Promise<Recipe[]> => requestData('/recipe/recipes', 'GET')

export const getRecipe = (recipeId: number): Promise<Recipe> =>
  requestData(`/recipe/recipes/${recipeId}`, 'GET')

export const addRecipe = (recipe: {
  title: string
  description?: string
  timeToCook?: number
  preparationTime?: number
  isPublic?: boolean
}): Promise<Recipe> => requestData('/recipe/recipes', 'POST', recipe)

export const updateRecipe = (
  recipeId: number,
  recipe: {
    title: string
    description?: string
    timeToCook?: number
    preparationTime?: number
    isPublic?: boolean
  },
): Promise<Recipe> => requestData(`/recipe/recipes/${recipeId}`, 'PUT', recipe)

export const deleteRecipe = (recipeId: number): Promise<void> =>
  requestData(`/recipe/recipes/${recipeId}`, 'DELETE')

export const getRecipeIngredients = (recipeId: number): Promise<RecipeIngredient[]> =>
  requestData(`/recipe/recipes/${recipeId}/ingredients`, 'GET')

export const addRecipeIngredient = (
  recipeId: number,
  ingredientId: number,
): Promise<ApiRow & { recipe_id: number; ingredient_id: number }> =>
  requestData(`/recipe/recipes/${recipeId}/ingredients`, 'POST', { ingredientId })

export const deleteRecipeIngredient = (
  recipeId: number,
  ingredientId: number,
): Promise<void> =>
  requestData(`/recipe/recipes/${recipeId}/ingredients/${ingredientId}`, 'DELETE')

export const getRecipeSteps = (recipeId: number): Promise<RecipeStep[]> =>
  requestData(`/recipe/recipes/${recipeId}/steps`, 'GET')

export const addRecipeStep = (
  recipeId: number,
  step: { instruction: string; orderId: number },
): Promise<RecipeStep> => requestData(`/recipe/recipes/${recipeId}/steps`, 'POST', step)

export const updateRecipeStep = (
  recipeId: number,
  stepId: number,
  step: { instruction: string; orderId: number },
): Promise<RecipeStep> =>
  requestData(`/recipe/recipes/${recipeId}/steps/${stepId}`, 'PUT', step)

export const deleteRecipeStep = (recipeId: number, stepId: number): Promise<void> =>
  requestData(`/recipe/recipes/${recipeId}/steps/${stepId}`, 'DELETE')

export const getRecipePhotos = (recipeId: number): Promise<RecipePhoto[]> =>
  requestData(`/recipe/recipes/${recipeId}/photos`, 'GET')

export const addRecipePhoto = (
  recipeId: number,
  photo: { imageData: string; orderId: number },
): Promise<RecipePhoto> => requestData(`/recipe/recipes/${recipeId}/photos`, 'POST', photo)

export const updateRecipePhoto = (
  recipeId: number,
  photoId: number,
  photo: { imageData: string; orderId: number },
): Promise<RecipePhoto> =>
  requestData(`/recipe/recipes/${recipeId}/photos/${photoId}`, 'PUT', photo)

export const deleteRecipePhoto = (recipeId: number, photoId: number): Promise<void> =>
  requestData(`/recipe/recipes/${recipeId}/photos/${photoId}`, 'DELETE')

export const getRecipeComments = (recipeId: number): Promise<RecipeComment[]> =>
  requestData(`/recipe/recipes/${recipeId}/comments`, 'GET')

export const addRecipeComment = (
  recipeId: number,
  value: string,
): Promise<RecipeComment> =>
  requestData(`/recipe/recipes/${recipeId}/comments`, 'POST', { value })

export const updateRecipeComment = (
  recipeId: number,
  commentId: number,
  value: string,
): Promise<RecipeComment> =>
  requestData(`/recipe/recipes/${recipeId}/comments/${commentId}`, 'PUT', { value })

export const deleteRecipeComment = (recipeId: number, commentId: number): Promise<void> =>
  requestData(`/recipe/recipes/${recipeId}/comments/${commentId}`, 'DELETE')

export const getRecipeReactions = (recipeId: number): Promise<RecipeReaction[]> =>
  requestData(`/recipe/recipes/${recipeId}/reactions`, 'GET')

export const addRecipeReaction = (
  recipeId: number,
  reactionId: number,
): Promise<ApiRow & { recipe_id: number; profile_id: number; reaction_id: number }> =>
  requestData(`/recipe/recipes/${recipeId}/reactions`, 'POST', { reactionId })

export const updateRecipeReaction = (
  recipeId: number,
  reactionId: number,
): Promise<ApiRow & { recipe_id: number; profile_id: number; reaction_id: number }> =>
  requestData(`/recipe/recipes/${recipeId}/reactions`, 'PUT', { reactionId })

export const deleteRecipeReaction = (recipeId: number): Promise<void> =>
  requestData(`/recipe/recipes/${recipeId}/reactions`, 'DELETE')

export const getPreferenceTypes = (): Promise<PreferenceType[]> =>
  requestData('/recipe/preference-types', 'GET')

export const addPreferenceType = (preferenceType: {
  name: string
  description?: string
}): Promise<PreferenceType> =>
  requestData('/recipe/preference-types', 'POST', preferenceType)

export const updatePreferenceType = (
  typeId: number,
  preferenceType: { name: string; description?: string },
): Promise<PreferenceType> =>
  requestData(`/recipe/preference-types/${typeId}`, 'PUT', preferenceType)

export const deletePreferenceType = (typeId: number): Promise<void> =>
  requestData(`/recipe/preference-types/${typeId}`, 'DELETE')

export const getPreferenceValues = (typeId: number): Promise<PreferenceValue[]> =>
  requestData(`/recipe/preference-types/${typeId}/values`, 'GET')

export const addPreferenceValue = (typeId: number, value: string): Promise<PreferenceValue> =>
  requestData(`/recipe/preference-types/${typeId}/values`, 'POST', { value })

export const updatePreferenceValue = (
  typeId: number,
  valueId: number,
  value: string,
): Promise<PreferenceValue> =>
  requestData(`/recipe/preference-types/${typeId}/values/${valueId}`, 'PUT', { value })

export const deletePreferenceValue = (typeId: number, valueId: number): Promise<void> =>
  requestData(`/recipe/preference-types/${typeId}/values/${valueId}`, 'DELETE')

export const getReactions = (): Promise<Reaction[]> => requestData('/recipe/reactions', 'GET')

export const addReaction = (reaction: {
  name: string
  description?: string
  weighting?: number
}): Promise<Reaction> => requestData('/recipe/reactions', 'POST', reaction)

export const updateReaction = (
  reactionId: number,
  reaction: { name: string; description?: string; weighting?: number },
): Promise<Reaction> => requestData(`/recipe/reactions/${reactionId}`, 'PUT', reaction)

export const deleteReaction = (reactionId: number): Promise<void> =>
  requestData(`/recipe/reactions/${reactionId}`, 'DELETE')

export const getMyProfile = (): Promise<Profile> => requestData('/recipe/me/profile', 'GET')

export const createMyProfile = (profile: {
  firstName: string
  surname: string
  profilePictureThumbnail?: string
}): Promise<Profile> => requestData('/recipe/me/profile', 'POST', profile)

export const updateMyProfile = (profile: {
  firstName: string
  surname: string
  profilePictureThumbnail?: string
}): Promise<Profile> => requestData('/recipe/me/profile', 'PUT', profile)

export const deleteMyProfile = (): Promise<void> => requestData('/recipe/me/profile', 'DELETE')

export const getMyPreferences = (): Promise<
  Array<
    ApiRow & {
      preference_type_id: number
      type_name: string
      preference_value_id: number
      value: string
    }
  >
> => requestData('/recipe/me/preferences', 'GET')

export const addMyPreference = (
  preferenceTypeId: number,
  preferenceValueId: number,
): Promise<ApiRow & { profile_id: number; preference_type_id: number; preference_value_id: number }> =>
  requestData('/recipe/me/preferences', 'POST', { preferenceTypeId, preferenceValueId })

export const updateMyPreference = (
  preferenceId: number,
  preferenceTypeId: number,
  preferenceValueId: number,
): Promise<ApiRow & { profile_id: number; preference_type_id: number; preference_value_id: number }> =>
  requestData(`/recipe/me/preferences/${preferenceId}`, 'PUT', {
    preferenceTypeId,
    preferenceValueId,
  })

export const deleteMyPreference = (preferenceId: number): Promise<void> =>
  requestData(`/recipe/me/preferences/${preferenceId}`, 'DELETE')
