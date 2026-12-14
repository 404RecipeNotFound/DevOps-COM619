//  GET    /api/v1/recipe/{uuid}   JWT          getRecipe(uuid)           drafts and private recipes: author only (403)
//  GET    /api/v1/recipe/me       JWT          getMyRecipes(page, size)  the user's own recipes, drafts included
//  POST   /api/v1/recipe          JWT + CSRF   createDraft(request?)     a private draft, 201
//  PUT    /api/v1/recipe/{uuid}   JWT + CSRF   updateRecipe(uuid, req)   replaces everything but the photos
//  DELETE /api/v1/recipe/{uuid}   JWT + CSRF   deleteRecipe(uuid)        author only, 204
//RecipeEditorController. Every endpoint needs a signed in user, guests only get the tiles (GuestApiHandler).
import { AuthenticatedApiHandler } from '../core/api-handler'
import type { TokenStore } from '../core/token-store'
import type { PageDto } from '../types/page'
import type {
  CreateRecipeDraftRequest,
  RecipeDetailDto,
  RecipeSummaryDto,
  UpdateRecipeRequest,
} from '../types/recipe'

export class RecipeApiHandler extends AuthenticatedApiHandler {
  constructor(tokens?: TokenStore) {
    super('/recipe', tokens)
  }

  getRecipe(uuid: string): Promise<RecipeDetailDto> {
    return this.get<RecipeDetailDto>(`/${uuid}`)
  }

  getMyRecipes(page = 0, size = 100): Promise<PageDto<RecipeSummaryDto>> {
    return this.get<PageDto<RecipeSummaryDto>>('/me', { query: { page, size } })
  }

  createDraft(request: CreateRecipeDraftRequest = {}): Promise<RecipeDetailDto> {
    return this.post<RecipeDetailDto>('', request)
  }

  updateRecipe(uuid: string, request: UpdateRecipeRequest): Promise<RecipeDetailDto> {
    return this.put<RecipeDetailDto>(`/${uuid}`, request)
  }

  deleteRecipe(uuid: string): Promise<void> {
    return this.delete(`/${uuid}`)
  }
}
