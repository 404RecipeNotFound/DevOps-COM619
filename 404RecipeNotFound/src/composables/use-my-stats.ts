import { ref, computed } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { getMyStats, type UserStats } from '@/services/stats-service'

//the highlights the stats page leads with, worked out from what the API sends back.
//kept separate from the composable so it can be tested without loading anything
export const summariseStats = (stats: UserStats) => {
  const recentLikes = stats.dailyLikes.reduce((sum, day) => sum + day.likes, 0)

  //only ever shown when it's good news, a quieter fortnight just doesn't get a comparison
  const previous = stats.likesPreviousPeriod
  const rounded = previous > 0 ? Math.round(((recentLikes - previous) / previous) * 100) : 0
  //a rise too small to round up to 1% isn't worth calling out
  const growthPercent = rounded >= 1 ? rounded : null

  //the earliest day wins a tie, so the label doesn't jump around as new days come in
  const bestDay = stats.dailyLikes.reduce<UserStats['dailyLikes'][number] | null>(
    (best, day) => (day.likes > 0 && day.likes > (best?.likes ?? 0) ? day : best),
    null,
  )

  //days in a row, counting back from today, with at least one like. Today not having one yet doesn't break it
  const days = [...stats.dailyLikes].reverse()
  if (days[0]?.likes === 0) days.shift()
  const firstGap = days.findIndex((day) => day.likes === 0)
  const streak = firstGap === -1 ? days.length : firstGap

  return {
    recentLikes,
    growthPercent,
    bestDay,
    streak,
    topRecipe: stats.recipes.find((r) => r.likes > 0) ?? null,
  }
}

//the signed in user's stats for the My stats page
export const useMyStats = () => {
  const auth = useAuthStore()

  const stats = ref<UserStats | null>(null)
  const loading = ref(false)
  const error = ref('')

  const summary = computed(() => (stats.value ? summariseStats(stats.value) : null))

  const load = async () => {
    const profileId = auth.user?.profileId
    //no profile means they can't have shared anything yet
    if (profileId == null) return

    loading.value = true
    error.value = ''
    try {
      stats.value = await getMyStats(profileId)
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Something went wrong, please try again.'
    } finally {
      loading.value = false
    }
  }

  //not awaited on purpose, load catches its own errors and puts them in error
  void load()

  return { stats, summary, loading, error, load }
}
