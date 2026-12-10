//The signed in user's stats for the My stats page.
//Note: the backend has no stats endpoint yet, and reactions don't record when they were made, so the likes here are
//made up (see the mock section below). The recipes and comment counts are real, from /recipe/recipes.
//Once an endpoint exists (e.g. GET /recipe/me/stats?days=15 -> UserStats, counting only the user's public recipes,
//with dailyLikes covering every one of the last `days` days, today last, and likesPreviousPeriod the total for the
//`days` days before that), getMyStats is the only thing that needs to change.

import * as api from '@/auth/api'
import { getMyRecipes } from '@/services/recipe-service'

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

//---- made up likes, remove once the API has a stats endpoint ----

//nobody can like recipes yet, so the mock makes up numbers for them. They're worked out from the recipe id and the
//date rather than Math.random, so the same recipe always shows the same numbers and refreshing doesn't change them.
const seededRandom = (seed: string) => {
  //FNV-1a hash of the seed, then one round of mulberry32 to spread it out to a number between 0 and 1
  let hash = 2166136261
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.codePointAt(i) ?? 0
    hash = Math.imul(hash, 16777619)
  }
  //no need to wrap this to 32 bits first, the bitwise ops and Math.imul on the next line already do it
  let t = hash + 0x6d2b79f5
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

//how well liked a recipe is overall, between 0.5 and 3.5 likes a day on a good day
const mockPopularity = (recipeId: string) => 0.5 + seededRandom(`${recipeId}:popularity`) * 3

const mockLikesOn = (recipeId: string, date: string) =>
  Math.floor(seededRandom(`${recipeId}:${date}`) * mockPopularity(recipeId) * 2)

//a failed count shouldn't stop the page showing, it just counts as none
const commentCount = (recipeId: string) =>
  api
    .getRecipeComments(Number(recipeId))
    .then((comments) => comments.length)
    .catch(() => 0)

//only public recipes count, private ones can't be seen or liked by anyone else
export const getMyStats = async (
  profileId: number,
  days = STATS_PERIOD_DAYS,
): Promise<UserStats> => {
  const shared = (await getMyRecipes(profileId)).filter((r) => !r.isDraft && r.isPublic)
  const recent = lastDays(days)
  const today = new Date()
  const previous = lastDays(
    days,
    new Date(today.getFullYear(), today.getMonth(), today.getDate() - days),
  )
  const comments = await Promise.all(shared.map((recipe) => commentCount(recipe.id)))

  const recipes = shared.map((recipe, index): RecipeStats => {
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
      comments: comments[index] ?? 0,
    }
  })

  const sum = (pick: (r: RecipeStats) => number) => recipes.reduce((n, r) => n + pick(r), 0)
  //most liked first, then by title
  recipes.sort((a, b) => b.likes - a.likes || a.title.localeCompare(b.title))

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
    recipes,
  }
}
