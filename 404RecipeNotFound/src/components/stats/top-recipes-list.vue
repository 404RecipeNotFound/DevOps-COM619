<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import type { RecipeStats } from '@/services/stats-service'

const props = defineProps<{
  recipes: RecipeStats[]
}>()

//bars are sized against the most liked recipe, so the top one always fills the track
const rows = computed(() => {
  const most = Math.max(...props.recipes.map((r) => r.likes), 1)
  return props.recipes.map((recipe, i) => ({
    ...recipe,
    rank: i + 1,
    title: recipe.title || 'Untitled recipe',
    share: (recipe.likes / most) * 100,
  }))
})
</script>

<template>
  <ol class="flex flex-col gap-y-3" aria-label="Your recipes by likes">
    <li v-for="recipe in rows" :key="recipe.recipeId" class="flex flex-row items-center gap-x-3">
      <span
        class="flex items-center justify-center shrink-0 size-6 rounded-full border border-(--colour-header-border) font-body text-[0.65rem] font-semibold text-(--colour-text)"
      >
        {{ recipe.rank }}
      </span>
      <div class="flex flex-col gap-y-1.5 min-w-0 grow">
        <div class="flex flex-row items-baseline justify-between gap-x-3">
          <RouterLink
            :to="{ name: 'guest.recipe', params: { recipeId: recipe.recipeId } }"
            class="font-body text-sm text-(--colour-text) truncate hover:underline"
          >
            {{ recipe.title }}
          </RouterLink>
          <span class="shrink-0 font-body text-xs tabular-nums text-(--colour-text-muted)">
            <span class="font-semibold text-(--colour-text)">{{
              recipe.likes.toLocaleString('en-GB')
            }}</span>
            {{ recipe.likes === 1 ? 'like' : 'likes' }}
          </span>
        </div>
        <span class="block h-2 rounded-full bg-(--colour-header-border)" aria-hidden="true">
          <span
            class="block h-full rounded-full bg-(--colour-accents)"
            :style="{ width: `${recipe.share}%` }"
          />
        </span>
      </div>
    </li>
  </ol>
</template>
