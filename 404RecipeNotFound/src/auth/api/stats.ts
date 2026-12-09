//The signed in user's stats
//  GET /recipe/me/stats   authenticated   getUserStats(days, timeZone)
import { request } from './client'

export interface ApiUserStats {
  //only published, public recipes are counted
  sharedRecipes: number
  totalLikes: number
  totalFavourites: number
  totalComments: number
  //every day including ones with no likes, oldest first and today last. Dates are YYYY-MM-DD
  dailyLikes: { date: string; likes: number }[]
  //total for the same number of days before that
  likesPreviousPeriod: number
  //most liked first
  recipes: {
    recipeUuid: string
    title: string
    likes: number
    favourites: number
    comments: number
  }[]
}

//days is 1 to 365, timeZone (e.g. Europe/London) decides when each day starts
export const getUserStats = (days: number, timeZone: string): Promise<ApiUserStats> =>
  request(
    'GET',
    `/recipe/me/stats?${new URLSearchParams({ days: String(days), timeZone }).toString()}`,
  )
