<script setup lang="ts">
import { RouterLink } from 'vue-router'
import type { RecipeFilter } from '@/services/recipe-service'

//switches which recipes My recipes shows. It's kept in the URL, so going back from a recipe returns to the same list
defineProps<{
  current: RecipeFilter
}>()

const filters: { key: RecipeFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'drafts', label: 'Drafts' },
  { key: 'published', label: 'Published' },
  { key: 'private', label: 'Private' },
  { key: 'favourites', label: 'Favourites' },
]
</script>

<template>
  <nav
    aria-label="Filter recipes"
    class="flex flex-row flex-wrap w-full md:w-fit gap-1 p-1 rounded-xl border border-(--colour-header-border) bg-(--tile-colour)"
  >
    <RouterLink
      v-for="filter in filters"
      :key="filter.key"
      :to="{ query: filter.key === 'all' ? {} : { show: filter.key } }"
      replace
      :aria-current="current === filter.key ? 'page' : undefined"
      class="flex-1 md:flex-none px-3 md:px-4 py-2 rounded-lg text-center font-body text-xs transition-colors focus-visible:outline-2 focus-visible:outline-(--colour-accents)"
      :class="
        current === filter.key
          ? 'bg-(--colour-header) text-(--colour-accents) font-semibold shadow-sm'
          : 'text-(--colour-text-muted) hover:text-(--colour-accents) hover:bg-(--colour-header)/60'
      "
    >
      {{ filter.label }}
    </RouterLink>
  </nav>
</template>
