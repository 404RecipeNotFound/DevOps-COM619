//The signed in user's stats for the My stats page, through /recipe/me/stats (see src/auth/api/stats.ts).
//Only published, public recipes count, as nobody else can see or like the others.
import { ApiError, getUserStats } from '@/auth/api'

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

export const getMyStats = async (days = STATS_PERIOD_DAYS): Promise<UserStats> => {
  try {
    const { timeZone } = Intl.DateTimeFormat().resolvedOptions()
    const stats = await getUserStats(days, timeZone)
    return {
      ...stats,
      recipes: stats.recipes.map(({ recipeUuid, ...recipe }) => ({
        recipeId: recipeUuid,
        ...recipe,
      })),
    }
  } catch (e) {
    if (e instanceof ApiError && (e.status === 401 || e.status === 403)) {
      throw new Error('You need to be signed in to do that.')
    }
    throw new Error('Something went wrong, please try again.')
  }
}
