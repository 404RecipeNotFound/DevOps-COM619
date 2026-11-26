<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import recipeStatusBadges from '@/components/recipes/recipe-status-badges.vue'
import type { Recipe } from '@/services/recipe-service'

const props = defineProps<{
  recipe: Recipe
}>()

const params = computed(() => ({ userUUID: props.recipe.ownerId, recipeUUID: props.recipe.id }))
const title = computed(() => props.recipe.title || 'Untitled recipe')
</script>

<template>
  <li
    class="flex flex-col gap-3 rounded-xl border border-(--colour-header-border) bg-(--tile-colour) px-4 py-3 md:flex-row md:items-center"
  >
    <div class="flex flex-col gap-y-1.5 min-w-0 grow">
      <RouterLink
        :to="{ name: 'auth.recipe.view', params }"
        class="w-fit font-heading text-lg text-(--text-recipe-heading) truncate max-w-full hover:underline"
      >
        {{ title }}
      </RouterLink>
      <recipe-status-badges :is-draft="recipe.isDraft" :is-public="recipe.isPublic" />
    </div>
    <RouterLink
      :to="{ name: 'auth.recipe.edit', params }"
      :aria-label="`Edit ${title}`"
      class="flex flex-row items-center justify-center gap-x-1.5 py-2 px-4 rounded-lg border border-(--colour-header-border) font-body text-xs text-(--colour-accents) hover:cursor-pointer"
    >
      <i-lucide-pencil class="size-3.5" />
      {{ recipe.isDraft ? 'Continue editing' : 'Edit' }}
    </RouterLink>
  </li>
</template>
