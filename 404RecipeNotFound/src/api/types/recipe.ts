//Shapes for the recipe controllers in COM619-Controller: RecipeEditorController (/api/v1/recipe),
//RecipePhotoController (/api/v1/recipe/{recipeUuid}/photos) and GuestController (/api/v1/guest).
//Field names are copied from the Java records. Dates are LocalDateTime ISO strings without a zone, and byte[]
//fields arrive as Base64 strings.

//RecipeIngredientDto: one ingredient on a recipe. uuid is the recipe's row, ingredientUuid the catalogue entry
export interface RecipeIngredientDto {
  uuid: string
  ingredientUuid: string
  ingredientName: string
  //e.g. "250g"
  measurement: string
  //an optional note, e.g. "softened"
  description: string | null
}

//RecipePhotoDto. Photos are always JPEG or PNG: the backend re-encodes uploads and strips their metadata
export interface RecipePhotoDto {
  uuid: string
  //Base64 bytes
  imageData: string
  //"image/jpeg" or "image/png"
  imageType: string | null
  orderId: number
  createdAt: string
}

//RecipeStepDto
export interface RecipeStepDto {
  uuid: string
  instruction: string
  orderId: number
}

//RecipeDetailDto, from GET/POST/PUT /api/v1/recipe
export interface RecipeDetailDto {
  uuid: string
  authorUuid: string
  title: string
  description: string | null
  //minutes
  timeToCook: number | null
  preparationTime: number | null
  //the yield, a whole number of at least 1
  portion: number | null
  isPublic: boolean
  isDraft: boolean
  createdAt: string
  ingredients: RecipeIngredientDto[]
  //in orderId order
  photos: RecipePhotoDto[]
  //in orderId order
  steps: RecipeStepDto[]
}

//RecipeSummaryDto, one of the signed in user's own recipes from GET /api/v1/recipe/me
export interface RecipeSummaryDto {
  uuid: string
  title: string
  description: string | null
  isPublic: boolean
  isDraft: boolean
  createdAt: string
}

//POST /api/v1/recipe (CreateRecipeDraftRequest). Both optional, a blank title becomes "Untitled Recipe"
export interface CreateRecipeDraftRequest {
  title?: string | null
  description?: string | null
}

//uuid null adds a new step, an existing step's uuid keeps it
export interface UpsertRecipeStepRequest {
  uuid: string | null
  instruction: string
  orderId: number
}

//uuid null adds a new row. ingredientUuid must be one of the seeded catalogue entries, else 400 "Unknown ingredient"
export interface UpsertRecipeIngredientRequest {
  uuid: string | null
  ingredientUuid: string
  //required, up to 100 characters
  measurement: string
  description: string | null
}

//PUT /api/v1/recipe/{uuid} (UpdateRecipeRequest). It replaces the whole recipe apart from its photos, so every
//list and flag must be sent. Publishing (isDraft false) also needs a step, an ingredient, a portion and both times
export interface UpdateRecipeRequest {
  title: string
  description: string | null
  //0 to 1440 minutes
  timeToCook: number | null
  preparationTime: number | null
  portion: number | null
  isPublic: boolean
  isDraft: boolean
  steps: UpsertRecipeStepRequest[]
  ingredients: UpsertRecipeIngredientRequest[]
}

//RecipeTileDto, a public, published recipe on the home feed (GET /api/v1/guest/tiles)
export interface RecipeTileDto {
  uuid: string
  title: string
  description: string | null
  authorUuid: string
  //the first photo as Base64, null when the recipe has none
  photo: string | null
  photoType: string | null
  likesCount: number
  favouritesCount: number
}
