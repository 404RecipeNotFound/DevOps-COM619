<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import recipeStatusBadges from '@/components/recipes/recipe-status-badges.vue'
import type { RecipeListItem } from '@/services/recipe-service'

const props = defineProps<{
  recipe: RecipeListItem
}>()

const params = computed(() => ({ recipeId: props.recipe.id }))
const title = computed(() => props.recipe.title || 'Untitled recipe')

//e.g. "8 Dec 2026"
const editedOn = computed(() =>
  new Date(props.recipe.updatedAt).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }),
)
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
      <div class="flex flex-row flex-wrap items-center gap-2">
        <recipe-status-badges
          v-if="recipe.isOwner"
          :is-draft="recipe.isDraft"
          :is-public="recipe.isPublic"
        />
        <i-mdi-star
          v-if="recipe.isFavourited"
          role="img"
          aria-label="One of your favourites"
          class="size-4 text-blue-600"
        />
        <span class="font-meta text-[0.65rem] text-(--colour-text-muted)">
          Last edited {{ editedOn }}
        </span>
      </div>
    </div>
    <RouterLink
      v-if="recipe.isOwner"
      :to="{ name: 'auth.recipe.edit', params }"
      :aria-label="`Edit ${title}`"
      class="flex flex-row items-center justify-center gap-x-1.5 py-2 px-4 rounded-lg border border-(--colour-header-border) font-body text-xs text-(--colour-accents) hover:cursor-pointer"
    >
      <i-lucide-pencil class="size-3.5" />
      {{ recipe.isDraft ? 'Continue editing' : 'Edit' }}
    </RouterLink>
  </li>
</template>
