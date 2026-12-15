<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import recipeStatusBadges from '@/components/recipes/recipe-status-badges.vue'
import type { Recipe } from '@/services/recipe-service'

const props = defineProps<{
  recipe: Recipe
}>()

//the page asks before anything is deleted (delete-recipe-modal), the row only says which one
const emit = defineEmits<{
  (e: 'delete', recipe: Recipe): void
}>()

const params = computed(() => ({ recipeId: props.recipe.id }))
const title = computed(() => props.recipe.title || 'Untitled recipe')

const actionClass =
  'flex flex-row items-center justify-center gap-x-1.5 py-2 px-4 rounded-lg border font-body text-xs hover:cursor-pointer max-md:flex-1'
</script>

<template>
  <li
    class="flex flex-col gap-3 rounded-xl border border-(--colour-header-border) bg-(--tile-colour) px-4 py-3 md:flex-row md:items-center"
  >
    <div class="flex flex-col gap-y-1.5 min-w-0 grow">
      <RouterLink
        :to="{ name: 'guest.recipe', params }"
        class="w-fit font-heading text-lg text-(--text-recipe-heading) truncate max-w-full hover:underline"
      >
        {{ title }}
      </RouterLink>
      <recipe-status-badges :is-draft="recipe.isDraft" :is-public="recipe.isPublic" />
    </div>
    <div class="flex flex-row gap-2">
      <RouterLink
        :to="{ name: 'auth.recipe.edit', params }"
        :aria-label="`Edit ${title}`"
        :class="[actionClass, 'border-(--colour-header-border) text-(--colour-accents)']"
      >
        <i-lucide-pencil class="size-3.5" />
        {{ recipe.isDraft ? 'Continue editing' : 'Edit' }}
      </RouterLink>
      <button
        type="button"
        :aria-label="`Delete ${title}`"
        :class="[
          actionClass,
          'border-red-700/40 text-red-700 dark:border-red-400/40 dark:text-red-400',
        ]"
        @click="emit('delete', recipe)"
      >
        <i-lucide-trash-2 class="size-3.5" aria-hidden="true" />
        Delete
      </button>
    </div>
  </li>
</template>
