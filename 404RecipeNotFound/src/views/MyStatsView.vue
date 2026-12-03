<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import layout from '@/components/layouts/account-layout.vue'
import headingText from '@/components/text/heading-text.vue'
import formError from '@/components/forms/alerts/form-error.vue'
import statTile from '@/components/stats/stat-tile.vue'
import dailyLikesChart from '@/components/stats/daily-likes-chart.vue'
import topRecipesList from '@/components/stats/top-recipes-list.vue'
import { useMyStats } from '@/composables/use-my-stats'
import { STATS_PERIOD_DAYS } from '@/services/stats-service'

const { stats, summary, loading, error } = useMyStats()

//the list only shows the leaders, the tiles above already cover the totals
const TOP_RECIPES = 5
const topRecipes = computed(() => stats.value?.recipes.slice(0, TOP_RECIPES) ?? [])

const plural = (n: number, word: string) =>
  `${n.toLocaleString('en-GB')} ${word}${n === 1 ? '' : 's'}`

const bestDayText = computed(() => {
  const best = summary.value?.bestDay
  if (!best) return ''
  const [year, month, day] = best.date.split('-').map(Number)
  const date = new Date(year!, month! - 1, day!).toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
  return `Your best day was ${date}, with ${plural(best.likes, 'like')}.`
})

const cardClass =
  'flex flex-col rounded-xl border border-(--colour-header-border) bg-(--tile-colour) px-5 py-4'
</script>

<template>
  <layout sidebar-note="A little look at how much people are enjoying your cooking.">
    <template #content>
      <div class="flex flex-col w-full max-w-4xl">
        <heading-text heading-text="My stats" class="text-4xl text-(--colour-accents) mb-2" />
        <p class="font-body text-xs text-(--colour-text-muted) mb-6">
          How your recipes are going down with everyone else.
        </p>

        <form-error :error="error" class="mb-4" />

        <p v-if="loading && !stats" class="font-body text-sm text-(--colour-text-muted)">
          Loading your stats...
        </p>

        <div
          v-else-if="stats && !stats.sharedRecipes"
          class="flex flex-col items-center gap-y-3 rounded-xl border border-dashed border-(--colour-header-border) px-4 py-8 text-center"
        >
          <i-lucide-chef-hat class="size-8 text-(--colour-accents)" />
          <p class="font-body text-sm text-(--colour-text-muted) max-w-sm">
            Your stats will appear here once you've published a public recipe. Everyone's got to
            start somewhere!
          </p>
          <RouterLink
            :to="{ name: 'user.recipes' }"
            class="py-2.5 px-4 rounded-lg bg-(--colour-accents) text-(--accent-text-colour) font-body text-xs"
          >
            Go to my recipes
          </RouterLink>
        </div>

        <div v-else-if="stats && summary" class="flex flex-col gap-y-4">
          <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
            <!-- headline: recent likes -->
            <section :class="cardClass" aria-labelledby="recent-likes-heading">
              <h2 id="recent-likes-heading" class="font-body text-xs text-(--colour-text-muted)">
                Likes in the last {{ STATS_PERIOD_DAYS }} days
              </h2>
              <p class="flex flex-row items-baseline gap-x-2 mt-1">
                <span class="font-body font-semibold text-5xl text-(--colour-text)">
                  {{ summary.recentLikes.toLocaleString('en-GB') }}
                </span>
                <i-lucide-heart class="size-5 text-(--colour-accents)" aria-hidden="true" />
              </p>
              <ul class="flex flex-col gap-y-1.5 mt-3 font-body text-xs text-(--colour-text)">
                <li v-if="summary.growthPercent" class="flex flex-row items-center gap-x-1.5">
                  <i-lucide-trending-up class="size-4 shrink-0 text-(--colour-accents)" />
                  Up {{ summary.growthPercent }}% on the {{ STATS_PERIOD_DAYS }} days before
                </li>
                <li v-if="summary.streak >= 2" class="flex flex-row items-center gap-x-1.5">
                  <i-lucide-flame class="size-4 shrink-0 text-(--colour-accents)" />
                  {{ summary.streak }} days in a row with a new like
                </li>
                <li v-if="summary.recentLikes > 0" class="flex flex-row items-center gap-x-1.5">
                  <i-lucide-sparkles class="size-4 shrink-0 text-(--colour-accents)" />
                  People are loving your cooking
                </li>
                <li v-else class="flex flex-row items-center gap-x-1.5">
                  <i-lucide-sparkles class="size-4 shrink-0 text-(--colour-accents)" />
                  A quiet fortnight, a new recipe is a great way to get things going
                </li>
              </ul>
            </section>

            <!-- most liked recipe -->
            <section
              v-if="summary.topRecipe"
              :class="cardClass"
              aria-labelledby="top-recipe-heading"
            >
              <h2
                id="top-recipe-heading"
                class="flex flex-row items-center gap-x-1.5 font-body text-xs text-(--colour-text-muted)"
              >
                <i-lucide-trophy class="size-4 text-(--colour-accents)" />
                Your most loved recipe
              </h2>
              <RouterLink
                :to="{ name: 'guest.recipe', params: { recipeId: summary.topRecipe.recipeId } }"
                class="w-fit mt-2 font-heading text-2xl text-(--text-recipe-heading) hover:underline"
              >
                {{ summary.topRecipe.title || 'Untitled recipe' }}
              </RouterLink>
              <p
                class="flex flex-row flex-wrap gap-x-4 gap-y-1 mt-3 font-body text-xs text-(--colour-text)"
              >
                <span class="flex flex-row items-center gap-x-1">
                  <i-lucide-heart class="size-3.5 text-(--colour-accents)" />
                  {{ plural(summary.topRecipe.likes, 'like') }}
                </span>
                <span class="flex flex-row items-center gap-x-1">
                  <i-lucide-star class="size-3.5 text-(--colour-accents)" />
                  {{ plural(summary.topRecipe.favourites, 'favourite') }}
                </span>
                <span class="flex flex-row items-center gap-x-1">
                  <i-lucide-message-circle class="size-3.5 text-(--colour-accents)" />
                  {{ plural(summary.topRecipe.comments, 'comment') }}
                </span>
              </p>
            </section>
          </div>

          <!-- all-time totals -->
          <div class="grid grid-cols-3 gap-2 sm:gap-4">
            <stat-tile label="Total likes" :value="stats.totalLikes">
              <template #icon><i-lucide-heart class="size-3.5" /></template>
            </stat-tile>
            <stat-tile label="Favourites" :value="stats.totalFavourites" note="Saved for later">
              <template #icon><i-lucide-star class="size-3.5" /></template>
            </stat-tile>
            <stat-tile label="Comments" :value="stats.totalComments">
              <template #icon><i-lucide-message-circle class="size-3.5" /></template>
            </stat-tile>
          </div>

          <section :class="cardClass" aria-labelledby="daily-likes-heading">
            <h2 id="daily-likes-heading" class="font-heading text-lg text-(--colour-text)">
              Likes per day
            </h2>
            <p class="font-body text-xs text-(--colour-text-muted) mb-2">
              {{ bestDayText || `The last ${STATS_PERIOD_DAYS} days.` }}
            </p>
            <daily-likes-chart :days="stats.dailyLikes" :highlight="summary.bestDay?.date" />
          </section>

          <section :class="cardClass" aria-labelledby="top-recipes-heading">
            <h2 id="top-recipes-heading" class="font-heading text-lg text-(--colour-text) mb-4">
              Your most liked recipes
            </h2>
            <top-recipes-list :recipes="topRecipes" />
          </section>
        </div>
      </div>
    </template>
  </layout>
</template>
