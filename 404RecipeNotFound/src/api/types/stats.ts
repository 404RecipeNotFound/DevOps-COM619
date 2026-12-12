//Shapes for UserStatsController (GET /api/v1/recipe/me/stats) in COM619-Controller. Only the user's published,
//public recipes are counted.

//DailyLikesDto
export interface DailyLikesDto {
  //YYYY-MM-DD in the time zone that was asked for
  date: string
  likes: number
}

//RecipeStatsDto
export interface RecipeStatsDto {
  recipeUuid: string
  title: string
  likes: number
  favourites: number
  comments: number
}

//UserStatsDto
export interface UserStatsDto {
  sharedRecipes: number
  totalLikes: number
  totalFavourites: number
  totalComments: number
  //one entry per day, days with no likes included, oldest first and today last
  dailyLikes: DailyLikesDto[]
  //total likes in the same number of days before dailyLikes starts
  likesPreviousPeriod: number
  //most liked first, then by title
  recipes: RecipeStatsDto[]
}
