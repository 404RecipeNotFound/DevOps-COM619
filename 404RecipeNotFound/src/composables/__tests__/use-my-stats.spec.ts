import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { summariseStats, useMyStats } from '@/composables/use-my-stats'
import { lastDays, STATS_PERIOD_DAYS, type UserStats } from '@/services/stats-service'
import { clearSession, refreshSession } from '@/auth'
import { addSignedInChef, useFakeBackend } from '@/testing/use-fake-backend'
import type { FakeBackend } from '@/testing/fake-backend'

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
  let profileId: number

  beforeEach(async () => {
    setActivePinia(createPinia())
    clearSession()
    backend = useFakeBackend()
    profileId = addSignedInChef(backend).profileId!
    await refreshSession()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("only counts the user's own public recipes", async () => {
    const shared = backend.addRecipe(profileId, { title: 'Shared' })
    backend.addRecipe(profileId, { title: 'Private', isPublic: false })
    const someoneElse = backend.addAccount({
      username: 'other',
      profile: { firstName: 'Other', surname: 'Cook' },
    })
    backend.addRecipe(someoneElse.profileId!, { title: 'Not mine' })

    const { stats } = useMyStats()
    await flushPromises()

    expect(stats.value?.sharedRecipes).toBe(1)
    expect(stats.value?.recipes.map((r) => r.recipeId)).toEqual([String(shared.id)])
    expect(stats.value?.dailyLikes).toHaveLength(STATS_PERIOD_DAYS)
    //the total includes every recent like
    const recent = stats.value!.dailyLikes.reduce((n, d) => n + d.likes, 0)
    expect(stats.value!.totalLikes).toBeGreaterThanOrEqual(recent)
  })

  it('counts the comments on each recipe from the backend', async () => {
    const recipe = backend.addRecipe(profileId, { title: 'Toast' })
    backend.comments.push(
      ...[1, 2].map((n) => ({
        id: 1000 + n,
        uuid: `comment-${n}`,
        recipe_id: recipe.id,
        created_by_profile_id: profileId,
        value: `Comment ${n}`,
        is_pinned: false,
        created_at: '2026-12-01T00:00:00Z',
        last_modified: '2026-12-01T00:00:00Z',
      })),
    )

    const { stats } = useMyStats()
    await flushPromises()

    expect(stats.value?.recipes[0]?.comments).toBe(2)
    expect(stats.value?.totalComments).toBe(2)
  })

  it('gives the same numbers every time it loads', async () => {
    backend.addRecipe(profileId, { title: 'Toast' })

    const first = useMyStats()
    await flushPromises()
    const second = useMyStats()
    await flushPromises()

    expect(first.stats.value).not.toBeNull()
    expect(second.stats.value).toEqual(first.stats.value)
  })
})
