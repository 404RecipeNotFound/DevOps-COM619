import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { summariseStats, useMyStats } from '@/composables/use-my-stats'
import { STATS_PERIOD_DAYS, type UserStats } from '@/services/stats-service'
import { signInAs, useFakeBackend } from '@/testing/use-fake-backend'
import type { FakeAccount, FakeBackend } from '@/testing/fake-backend'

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

describe('useMyStats', () => {
  let backend: FakeBackend
  let me: FakeAccount

  beforeEach(async () => {
    setActivePinia(createPinia())
    backend = useFakeBackend()
    me = backend.addAccount('chef')
    await signInAs(backend, me)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("loads the user's likes, favourites and comments from the backend", async () => {
    const fan = backend.addAccount('fan')
    const toast = backend.addRecipe(me, { title: 'Toast' })
    backend.addRecipe(me, { title: 'Private', isPublic: false })
    backend.addRecipe(fan, { title: 'Not mine' })
    backend.addReaction(toast, fan, 'like')
    backend.addReaction(toast, fan, 'favourite')
    backend.addComment(toast, fan, 'Lovely')

    const { stats, summary, error } = useMyStats()
    await flushPromises()

    expect(error.value).toBe('')
    expect(stats.value).toMatchObject({
      sharedRecipes: 1,
      totalLikes: 1,
      totalFavourites: 1,
      totalComments: 1,
      recipes: [{ recipeId: toast.uuid, title: 'Toast', likes: 1, favourites: 1, comments: 1 }],
    })
    expect(stats.value?.dailyLikes).toHaveLength(STATS_PERIOD_DAYS)
    expect(summary.value).toMatchObject({ recentLikes: 1, streak: 1 })
  })

  it('shows an error when the stats cannot be loaded', async () => {
    vi.stubGlobal('fetch', async () => new Response(null, { status: 500 }))

    const { stats, error, loading } = useMyStats()
    await flushPromises()

    expect(stats.value).toBeNull()
    expect(error.value).toBe('Something went wrong, please try again.')
    expect(loading.value).toBe(false)
  })
})
