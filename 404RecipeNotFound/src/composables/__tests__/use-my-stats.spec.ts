import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { summariseStats, useMyStats } from '@/composables/use-my-stats'
import { lastDays, STATS_PERIOD_DAYS, type UserStats } from '@/services/stats-service'
import { clearSession, refreshSession } from '@/auth'
import { addSignedInChef, useFakeBackend } from '@/testing/use-fake-backend'
import { userUuid, type FakeBackend } from '@/testing/fake-backend'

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

describe('useMyStats', () => {
  let backend: FakeBackend
  let authorUuid: string

  beforeEach(async () => {
    setActivePinia(createPinia())
    clearSession()
    backend = useFakeBackend()
    authorUuid = addSignedInChef(backend).uuid
    await refreshSession()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("only counts the user's own public recipes", async () => {
    const shared = backend.addRecipe(authorUuid, { title: 'Shared' })
    backend.addRecipe(authorUuid, { title: 'Private', isPublic: false })
    const someoneElse = backend.addAccount({
      username: 'other',
      firstName: 'Other',
      surname: 'Cook',
    })
    backend.addRecipe(someoneElse.uuid, { title: 'Not mine' })

    const { stats } = useMyStats()
    await flushPromises()

    expect(stats.value?.sharedRecipes).toBe(1)
    expect(stats.value?.recipes.map((r) => r.recipeId)).toEqual([shared.uuid])
    expect(stats.value?.dailyLikes).toHaveLength(STATS_PERIOD_DAYS)
    //the total includes every recent like
    const recent = stats.value!.dailyLikes.reduce((n, d) => n + d.likes, 0)
    expect(stats.value!.totalLikes).toBeGreaterThanOrEqual(recent)
  })

  it('counts the comments on each recipe from the backend', async () => {
    const recipe = backend.addRecipe(authorUuid, { title: 'Toast' })
    backend.addComment(recipe.uuid, authorUuid, 'Comment 1')
    backend.addComment(recipe.uuid, authorUuid, 'Comment 2')

    const { stats } = useMyStats()
    await flushPromises()

    expect(stats.value?.recipes[0]?.comments).toBe(2)
    expect(stats.value?.totalComments).toBe(2)
  })

  it('uses the real likes and favourites, and asks for them in the browser time zone', async () => {
    const recipe = backend.addRecipe(authorUuid, { title: 'Toast' })
    const fan = backend.addAccount({ username: 'fan' })
    backend.addReaction(recipe.uuid, fan.uuid, 'like')
    backend.addReaction(recipe.uuid, authorUuid, 'like')
    backend.addReaction(recipe.uuid, fan.uuid, 'favourite')
    //too long ago for the chart, but still in the total
    backend.addReaction(recipe.uuid, userUuid('old'), 'like', new Date(Date.UTC(2020, 0, 1)))

    const { stats } = useMyStats()
    await flushPromises()

    expect(stats.value).toMatchObject({ totalLikes: 3, totalFavourites: 1, sharedRecipes: 1 })
    const days = stats.value!.dailyLikes
    expect(days[days.length - 1]?.likes).toBe(2)
    const request = backend.requests.find((r) => r.path.startsWith('/api/v1/recipe/me/stats'))!
    const query = new URL(request.path, 'http://localhost').searchParams
    expect(query.get('days')).toBe(String(STATS_PERIOD_DAYS))
    expect(query.get('timeZone')).toBe(Intl.DateTimeFormat().resolvedOptions().timeZone)
  })

  it('gives the same numbers every time it loads', async () => {
    backend.addRecipe(authorUuid, { title: 'Toast' })

    const first = useMyStats()
    await flushPromises()
    const second = useMyStats()
    await flushPromises()

    expect(first.stats.value).not.toBeNull()
    expect(second.stats.value).toEqual(first.stats.value)
  })
})
