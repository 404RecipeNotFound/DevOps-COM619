<script setup lang="ts">
import { RouterLink, useRoute } from 'vue-router'

export type RecipeSection = 'instructions' | 'ingrediants' | 'gallery'

//segmented control for switching between a recipe's sections, the current one sits raised in the track.
//the section names match the ?section= query the page already uses (including ingrediants)
withDefaults(
  defineProps<{
    current: string
    //how many steps/ingredients/photos each section has, shown in a little badge
    counts?: Partial<Record<RecipeSection, number>>
    //swap the current history entry instead of adding one, so the back button skips it
    replace?: boolean
  }>(),
  {
    counts: () => ({}),
    replace: false,
  },
)

const route = useRoute()

const sections: { key: RecipeSection; label: string }[] = [
  { key: 'instructions', label: 'Instructions' },
  { key: 'ingrediants', label: 'Ingredients' },
  { key: 'gallery', label: 'Gallery' },
]
</script>

<template>
  <nav
    aria-label="Recipe sections"
    class="flex flex-row w-full md:w-auto gap-1 p-1 rounded-xl border border-(--colour-header-border) bg-(--tile-colour)"
  >
    <RouterLink
      v-for="section in sections"
      :key="section.key"
      :to="{ query: { ...route.query, section: section.key }, hash: '' }"
      :replace="replace"
      :aria-current="current === section.key ? 'page' : undefined"
      class="group flex flex-1 md:flex-none flex-col md:flex-row items-center justify-center gap-1 md:gap-2 px-2 md:px-4 py-2 rounded-lg font-body text-xs md:text-sm transition-colors focus-visible:outline-2 focus-visible:outline-(--colour-accents)"
      :class="
        current === section.key
          ? 'bg-(--colour-header) text-(--colour-accents) font-semibold shadow-sm'
          : 'text-(--colour-text-muted) hover:text-(--colour-accents) hover:bg-(--colour-header)/60'
      "
    >
      <i-lucide-list-ordered v-if="section.key === 'instructions'" class="size-4" />
      <i-lucide-shopping-basket v-else-if="section.key === 'ingrediants'" class="size-4" />
      <i-lucide-images v-else class="size-4" />
      <span class="flex flex-row items-center gap-1.5">
        {{ section.label }}
        <span
          v-if="counts[section.key] !== undefined"
          class="hidden md:inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full font-meta text-[0.65rem] transition-colors"
          :class="
            current === section.key
              ? 'bg-(--colour-accents) text-(--accent-text-colour)'
              : 'bg-divider text-(--colour-text-muted)'
          "
        >
          {{ counts[section.key] }}
        </span>
      </span>
    </RouterLink>
  </nav>
</template>
