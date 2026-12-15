<script setup lang="ts">
import stockImage from '@/assets/images/cake-hero.jpg'

//imageSrc swaps the stock photo (and its credit) for another, e.g. a recipe's own photo.
//noImage drops the picture altogether, leaving just the title and actions on a plain bar
defineProps<{
  imageSrc?: string
  imageAlt?: string
  noImage?: boolean
}>()
</script>

<template>
  <div
    v-if="noImage"
    class="relative flex flex-row flex-wrap items-center justify-between gap-x-6 gap-y-3 w-full py-8 px-6 bg-(--colour-header) border-b border-(--colour-header-border) text-(--colour-text)"
  >
    <div class="flex flex-row items-center gap-x-2 min-w-0">
      <slot />
    </div>
    <div v-if="$slots.actions" class="shrink-0">
      <slot name="actions" />
    </div>
  </div>
  <div v-else class="relative w-full aspect-video max-h-128 overflow-hidden">
    <!--
      Our hero image - refactor later into carousel
      Stock photo by Los Muertos Crew on Pexels: https://www.pexels.com/photo/a-person-making-cake-8477756/
    -->
    <img
      :src="imageSrc || stockImage"
      :alt="imageAlt || 'Food hero'"
      class="w-full h-full object-cover object-center"
    />

    <!-- Overlay on the image (gray filter - turn up and down as suited) -->
    <div class="absolute inset-0 bg-gray-800/40 pointer-events-none"></div>

    <!-- Our hero title -->
    <div
      class="absolute inset-0 flex flex-row justify-between gap-x-6 py-12 px-6 h-full w-full text-gray-50"
    >
      <div class="flex flex-row items-center h-24 gap-x-2 min-w-0">
        <slot />
      </div>
      <!-- top right corner, above the title on mobile so they don't fight for space -->
      <div v-if="$slots.actions" class="shrink-0 max-md:absolute max-md:top-3 max-md:right-4">
        <slot name="actions" />
      </div>
    </div>

    <!-- Frontend photo credit, only for the stock photo -->
    <div v-if="!imageSrc" class="absolute bottom-2 right-3 z-10 text-xs text-gray-200/80">
      Photo by
      <a
        href="https://www.pexels.com/photo/a-person-making-cake-8477756/"
        target="_blank"
        rel="noopener noreferrer"
        class="underline hover:text-white transition-colors"
      >
        Los Muertos Crew
      </a>
      on Pexels
    </div>
  </div>
</template>
