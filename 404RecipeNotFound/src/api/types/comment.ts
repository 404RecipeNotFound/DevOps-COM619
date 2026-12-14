//Shapes for RecipeCommentController (/api/v1/recipe/{recipeUuid}/comments) in COM619-Controller.

//RecipeCommentDto. GET returns top-level comments with their replies nested inside. Replies are one level deep:
//a reply's own replies list is always empty
export interface RecipeCommentDto {
  uuid: string
  recipeUuid: string
  authorUuid: string
  //first name and surname, or "Anonymous" when the author gave neither
  authorDisplayName: string
  //null for a top-level comment
  parentCommentUuid: string | null
  value: string
  isPinned: boolean
  //Instant, an ISO string with a Z
  createdAt: string
  lastModified: string
  replies: RecipeCommentDto[]
}

//POST body (CreateRecipeCommentRequest). parentCommentUuid makes it a reply, and must be a top-level comment
export interface CreateRecipeCommentRequest {
  value: string
  parentCommentUuid?: string | null
}

//PATCH body (UpdateRecipeCommentRequest). value is for the comment's author, isPinned for the recipe's author
export interface UpdateRecipeCommentRequest {
  value?: string
  isPinned?: boolean
}
