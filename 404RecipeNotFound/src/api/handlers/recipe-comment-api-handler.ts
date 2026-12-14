//  GET    /api/v1/recipe/{recipeUuid}/comments                 JWT          getComments(recipeUuid)
//  POST   /api/v1/recipe/{recipeUuid}/comments                 JWT + CSRF   addComment(recipeUuid, request)   201
//  PATCH  /api/v1/recipe/{recipeUuid}/comments/{commentUuid}   JWT + CSRF   updateComment(recipeUuid, commentUuid, changes)
//  DELETE /api/v1/recipe/{recipeUuid}/comments/{commentUuid}   JWT + CSRF   deleteComment(recipeUuid, commentUuid)
//RecipeCommentController. Comments on a draft or private recipe are only open to its author (403).
//Only the comment's author can change its text, only the recipe's author can pin (top-level only, 3 at most, 409
//past that). Either of them can delete it, and deleting a comment deletes its replies.
import { AuthenticatedApiHandler } from '../core/api-handler'
import type { TokenStore } from '../core/token-store'
import type {
  CreateRecipeCommentRequest,
  RecipeCommentDto,
  UpdateRecipeCommentRequest,
} from '../types/comment'

export class RecipeCommentApiHandler extends AuthenticatedApiHandler {
  constructor(tokens?: TokenStore) {
    super('/recipe', tokens)
  }

  //top-level comments, each with its replies
  getComments(recipeUuid: string): Promise<RecipeCommentDto[]> {
    return this.get<RecipeCommentDto[]>(`/${recipeUuid}/comments`)
  }

  addComment(recipeUuid: string, request: CreateRecipeCommentRequest): Promise<RecipeCommentDto> {
    return this.post<RecipeCommentDto>(`/${recipeUuid}/comments`, request)
  }

  updateComment(
    recipeUuid: string,
    commentUuid: string,
    changes: UpdateRecipeCommentRequest,
  ): Promise<RecipeCommentDto> {
    return this.patch<RecipeCommentDto>(`/${recipeUuid}/comments/${commentUuid}`, changes)
  }

  deleteComment(recipeUuid: string, commentUuid: string): Promise<void> {
    return this.delete(`/${recipeUuid}/comments/${commentUuid}`)
  }
}
