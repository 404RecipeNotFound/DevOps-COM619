import { describe, it, expect, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { summariseStats, useMyStats } from '@/composables/use-my-stats'
import { blankRecipe, type Recipe } from '@/services/recipe-service'
import { lastDays, STATS_PERIOD_DAYS, type UserStats } from '@/services/stats-service'
import { setSession, clearSession } from '@/auth'

//the mock services wait 300ms to feel like a real request
const waitForMock = () => new Promise((resolve) => setTimeout(resolve, 350))

//stats with the given likes per day, oldest first and today last
const statsWith = (likes: number[], changes: Partial<UserStats> = {}): UserStats => ({
  sharedRecipes: 1,
  totalLikes: 0,
  totalFavourites: 0,
  totalComments: 0,
  dailyLikes: likes.map((n, i) => ({
    date: `2026-11-${String(i + 1).padStart(2, '0')}`,
    likes: n,
  })),
  likesPreviousPeriod: 0,
  recipes: [],
  ...changes,
})

describe('summariseStats', () => {
  it('adds up the recent likes and finds the best day', () => {
    const summary = summariseStats(statsWith([1, 4, 2, 4, 0]))
    expect(summary.recentLikes).toBe(11)
    //the earliest of two equal days wins
    expect(summary.bestDay).toEqual({ date: '2026-11-02', likes: 4 })
  })

  it('only shows growth when likes went up', () => {
    expect(summariseStats(statsWith([5, 5], { likesPreviousPeriod: 8 })).growthPercent).toBe(25)
    expect(summariseStats(statsWith([5, 5], { likesPreviousPeriod: 10 })).growthPercent).toBeNull()
    expect(summariseStats(statsWith([5, 5], { likesPreviousPeriod: 20 })).growthPercent).toBeNull()
    //nothing to compare against
    expect(summariseStats(statsWith([5, 5], { likesPreviousPeriod: 0 })).growthPercent).toBeNull()
  })

  it('counts the streak back from today, and today being quiet so far does not break it', () => {
    expect(summariseStats(statsWith([0, 1, 2, 3])).streak).toBe(3)
    expect(summariseStats(statsWith([1, 0, 2, 3, 0])).streak).toBe(2)
    expect(summariseStats(statsWith([1, 1, 1])).streak).toBe(3)
    expect(summariseStats(statsWith([1, 2, 0, 0])).streak).toBe(0)
  })

  it('has no best day or top recipe when nothing has been liked', () => {
    const summary = summariseStats(
      statsWith([0, 0], {
        recipes: [{ recipeId: 'a', title: 'Toast', likes: 0, favourites: 0, comments: 0 }],
      }),
    )
    expect(summary.bestDay).toBeNull()
    expect(summary.topRecipe).toBeNull()
  })
})

describe('lastDays', () => {
  it('ends on today and goes back the right number of days, across a month end', () => {
    expect(lastDays(3, new Date(2026, 11, 1))).toEqual(['2026-11-29', '2026-11-30', '2026-12-01'])
  })
})

describe('useMyStats with the mock service', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    clearSession()
    localStorage.clear()
  })

  const store = (ownerId: string, changes: Partial<Recipe> = {}) => {
    const recipe = {
      ...blankRecipe(ownerId),
      id: crypto.randomUUID(),
      title: 'Toast',
      isDraft: false,
      ...changes,
    }
    localStorage.setItem(`recipes.${recipe.id}`, JSON.stringify(recipe))
    return recipe
  }

  it("only counts the user's own published, public recipes", async () => {
    setSession('mock-token', { id: 'me', email: 'me@example.com' })
    const shared = store('me', { title: 'Shared' })
    store('me', { title: 'Draft', isDraft: true })
    store('me', { title: 'Private', isPublic: false })
    store('someone-else', { title: 'Not mine' })

    const { stats } = useMyStats()
    await waitForMock()

    expect(stats.value?.sharedRecipes).toBe(1)
    expect(stats.value?.recipes.map((r) => r.recipeId)).toEqual([shared.id])
    expect(stats.value?.dailyLikes).toHaveLength(STATS_PERIOD_DAYS)
    //the total includes every recent like
    const recent = stats.value!.dailyLikes.reduce((n, d) => n + d.likes, 0)
    expect(stats.value!.totalLikes).toBeGreaterThanOrEqual(recent)
  })

  it('gives the same numbers every time it loads', async () => {
    setSession('mock-token', { id: 'me', email: 'me@example.com' })
    store('me')

    const first = useMyStats()
    await waitForMock()
    const second = useMyStats()
    await waitForMock()

    expect(second.stats.value).toEqual(first.stats.value)
  })
})
