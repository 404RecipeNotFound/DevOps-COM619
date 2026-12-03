//TODO: the backend isn't built yet. Like recipe-service.ts, setting VITE_API_URL in a .env.local file switches this
//over to the real endpoint, and leaving it unset uses the mock below.
//Expected API (requires the auth token as a Bearer header):
//  GET {VITE_API_URL}/api/users/me/stats?days=15  ->  UserStats
//      only counts the signed in user's published, public recipes - drafts and private recipes can't be liked.
//      dailyLikes has one entry for every one of the last `days` days (today last), including days with 0 likes,
//      and likesPreviousPeriod is the total for the `days` days before that, so the page can compare the two.
//If the backend team picks different routes or field names, this file is the only place that needs to change.

import { getMyRecipes, type Recipe } from '@/services/recipe-service'
import { MOCK_COMMENTS_KEY, type RecipeComment } from '@/services/comment-service'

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

const API_URL = import.meta.env.VITE_API_URL as string | undefined

const fetchStats = async (token: string, days: number): Promise<UserStats> => {
  const response = await fetch(`${API_URL}/api/users/me/stats?days=${days}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!response.ok) {
    const data = await response.json().catch(() => null)
    throw new Error(data?.message ?? 'Something went wrong, please try again.')
  }
  return response.json()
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

//---- mock, remove once the API is live ----

//nobody can like recipes yet, so the mock makes up numbers for them. They're worked out from the recipe id and the
//date rather than Math.random, so the same recipe always shows the same numbers and refreshing doesn't change them.
const seededRandom = (seed: string) => {
  //FNV-1a hash of the seed, then one round of mulberry32 to spread it out to a number between 0 and 1
  let hash = 2166136261
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  let t = (hash + 0x6d2b79f5) | 0
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

//how well liked a recipe is overall, between 0.5 and 3.5 likes a day on a good day
const mockPopularity = (recipeId: string) => 0.5 + seededRandom(`${recipeId}:popularity`) * 3

const mockLikesOn = (recipeId: string, date: string) =>
  Math.floor(seededRandom(`${recipeId}:${date}`) * mockPopularity(recipeId) * 2)

const mockCommentCounts = (): Record<string, number> => {
  const all: Record<string, RecipeComment[]> = JSON.parse(
    localStorage.getItem(MOCK_COMMENTS_KEY) ?? '{}',
  )
  return Object.fromEntries(Object.entries(all).map(([id, comments]) => [id, comments.length]))
}

const mockGetStats = async (token: string, userId: string, days: number): Promise<UserStats> => {
  const shared = (await getMyRecipes(token, userId)).filter((r: Recipe) => !r.isDraft && r.isPublic)
  const recent = lastDays(days)
  const today = new Date()
  const previous = lastDays(
    days,
    new Date(today.getFullYear(), today.getMonth(), today.getDate() - days),
  )
  const comments = mockCommentCounts()

  const recipes = shared.map((recipe): RecipeStats => {
    const recentLikes = recent.reduce((sum, date) => sum + mockLikesOn(recipe.id, date), 0)
    const previousLikes = previous.reduce((sum, date) => sum + mockLikesOn(recipe.id, date), 0)
    //likes from before both periods, so the all-time total is bigger than the recent ones (and never 0)
    const olderLikes = 5 + Math.floor(seededRandom(`${recipe.id}:older`) * 55)
    const likes = recentLikes + previousLikes + olderLikes
    return {
      recipeId: recipe.id,
      title: recipe.title,
      likes,
      favourites: Math.floor(likes * (0.2 + seededRandom(`${recipe.id}:favourites`) * 0.3)),
      comments: comments[recipe.id] ?? 0,
    }
  })

  const sum = (pick: (r: RecipeStats) => number) => recipes.reduce((n, r) => n + pick(r), 0)

  return {
    sharedRecipes: shared.length,
    totalLikes: sum((r) => r.likes),
    totalFavourites: sum((r) => r.favourites),
    totalComments: sum((r) => r.comments),
    dailyLikes: recent.map((date) => ({
      date,
      likes: shared.reduce((n, r) => n + mockLikesOn(r.id, date), 0),
    })),
    likesPreviousPeriod: previous.reduce(
      (total, date) => total + shared.reduce((n, r) => n + mockLikesOn(r.id, date), 0),
      0,
    ),
    recipes: recipes.sort((a, b) => b.likes - a.likes || a.title.localeCompare(b.title)),
  }
}

//userId is only used by the mock, the real API works out who is signed in from the token
export const getMyStats = (token: string, userId: string, days = STATS_PERIOD_DAYS) =>
  API_URL ? fetchStats(token, days) : mockGetStats(token, userId, days)
