<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import layout from '@/components/layouts/account-layout.vue'
import headingText from '@/components/text/heading-text.vue'
import formError from '@/components/forms/alerts/form-error.vue'
import myRecipeFilters from '@/components/recipes/my-recipe-filters.vue'
import myRecipeRow from '@/components/recipes/my-recipe-row.vue'
import { useMyRecipes } from '@/composables/use-my-recipes'
import type { RecipeFilter } from '@/services/recipe-service'

//what to say when there's nothing to list
const emptyMessages: Record<RecipeFilter, string> = {
  all: 'You haven\'t written any recipes yet. Hit "New recipe" to get started.',
  drafts: "You don't have any drafts.",
  published: "You haven't published any recipes yet.",
  private: "You don't have any private recipes.",
  favourites: "You haven't added any recipes to your favourites yet.",
}

const route = useRoute()
const filter = computed<RecipeFilter>(() => {
  const show = String(route.query.show)
  return Object.keys(emptyMessages).includes(show) ? (show as RecipeFilter) : 'all'
})

const { recipes, loading, error } = useMyRecipes(filter)
</script>

<template>
  <layout sidebar-note="Everything you've written, drafts included. Only you can see your drafts.">
    <template #content>
      <div class="flex flex-col w-full max-w-4xl">
        <div class="flex flex-col gap-3 mb-6 md:flex-row md:items-end md:justify-between">
          <div class="flex flex-col">
            <heading-text heading-text="My recipes" class="text-4xl text-(--colour-accents) mb-2" />
            <p class="font-body text-xs text-(--colour-text-muted)">
              Start a new recipe, or pick up where you left off.
            </p>
          </div>
          <!--opens a blank editor, nothing is saved until they press Save draft or Publish-->
          <RouterLink
            :to="{ name: 'auth.recipe.new' }"
            class="flex flex-row items-center justify-center gap-x-1.5 py-2.5 px-4 rounded-lg bg-(--colour-accents) text-(--accent-text-colour) font-body text-xs hover:cursor-pointer"
          >
            <i-lucide-plus class="size-4" />
            New recipe
          </RouterLink>
        </div>

        <my-recipe-filters :current="filter" class="mb-4" />

        <form-error :error="error" class="mb-4" />

        <p v-if="loading && !recipes.length" class="font-body text-sm text-(--colour-text-muted)">
          Loading your recipes...
        </p>
        <p
          v-else-if="!recipes.length && !error"
          class="rounded-xl border border-dashed border-(--colour-header-border) px-4 py-8 text-center font-body text-sm text-(--colour-text-muted)"
        >
          {{ emptyMessages[filter] }}
        </p>
        <ul v-else-if="recipes.length" class="flex flex-col gap-y-3" aria-label="Your recipes">
          <my-recipe-row v-for="recipe in recipes" :key="recipe.id" :recipe="recipe" />
        </ul>
      </div>
    </template>
  </layout>
</template>
