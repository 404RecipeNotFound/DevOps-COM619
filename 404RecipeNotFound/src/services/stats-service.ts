//The signed in user's stats for the My stats page, from GET /api/v1/recipe/me/stats (UserStatsController, see
//src/api/handlers/user-stats-api-handler.ts). The backend counts only the user's published, public recipes and
//works out which day each like fell on in the user's own time zone.
import { ApiError, statsApi, type UserStatsDto } from '@/api'

//how many days the "recent" stats cover
export const STATS_PERIOD_DAYS = 15

export interface RecipeStats {
  recipeId: string
  title: string
  likes: number
  favourites: number
  comments: number
}

export interface DailyLikes {
  //YYYY-MM-DD in the user's own time zone
  date: string
  likes: number
}

export interface UserStats {
  //published, public recipes - the ones other people can see and like
  sharedRecipes: number
  totalLikes: number
  totalFavourites: number
  totalComments: number
  //oldest first, today last
  dailyLikes: DailyLikes[]
  likesPreviousPeriod: number
  //most liked first
  recipes: RecipeStats[]
}

//YYYY-MM-DD for a local date, toISOString would shift it to UTC and could land on the wrong day
export const toDateKey = (date: Date) =>
  [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')

//the last `days` days as YYYY-MM-DD, oldest first and ending on `today`
export const lastDays = (days: number, today = new Date()) =>
  Array.from({ length: days }, (_, i) => {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (days - 1 - i))
    return toDateKey(date)
  })

//the browser's IANA time zone, e.g. Europe/London. Left out if it can't be read, so the backend uses its default
const browserTimeZone = (): string | undefined => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || undefined
  } catch {
    return undefined
  }
}

const fromApi = (stats: UserStatsDto): UserStats => ({
  sharedRecipes: stats.sharedRecipes,
  totalLikes: stats.totalLikes,
  totalFavourites: stats.totalFavourites,
  totalComments: stats.totalComments,
  dailyLikes: stats.dailyLikes.map((day) => ({ date: day.date, likes: day.likes })),
  likesPreviousPeriod: stats.likesPreviousPeriod,
  recipes: stats.recipes.map((recipe) => ({
    recipeId: recipe.recipeUuid,
    title: recipe.title,
    likes: recipe.likes,
    favourites: recipe.favourites,
    comments: recipe.comments,
  })),
})

export const getMyStats = async (days = STATS_PERIOD_DAYS): Promise<UserStats> => {
  try {
    return fromApi(await statsApi.getStats(days, browserTimeZone()))
  } catch (e) {
    if (e instanceof ApiError && e.status === 401)
      throw new Error('You need to be signed in to do that.')
    if (e instanceof ApiError && e.isNetworkError) throw new Error(e.message)
    throw new Error('We could not load your stats, please try again.')
  }
}
