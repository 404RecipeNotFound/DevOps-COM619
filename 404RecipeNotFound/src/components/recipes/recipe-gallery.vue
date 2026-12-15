<script setup lang="ts">
import type { RecipeImage } from '@/services/recipe-service'
import galleryCaption from '@/components/recipes/recipe-gallery-caption.vue'

defineProps<{
  images: RecipeImage[]
}>()
</script>

<template>
  <li v-if="!images.length" class="font-body text-sm text-(--colour-text-muted)">
    No photos have been added yet.
  </li>
  <li v-else class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
    <figure v-for="(image, index) in images" :key="image.id" class="flex flex-col gap-y-1">
      <img
        :src="image.url"
        :alt="image.caption || `Recipe photo ${index + 1}`"
        class="w-full aspect-4/3 object-cover rounded-lg bg-divider"
        loading="lazy"
      />
      <galleryCaption v-if="image.caption.trim()" :caption="image.caption.trim()" />
    </figure>
  </li>
</template>
