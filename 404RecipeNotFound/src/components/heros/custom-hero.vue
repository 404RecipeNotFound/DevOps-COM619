<script setup lang="ts">
import heroImage from '@/assets/images/cake-hero.jpg'
</script>

<template>
  <div class="relative w-full aspect-video max-h-128 overflow-hidden">
    <!-- Our hero image - refactor later into carousel -->
    <img :src="heroImage" alt="Food hero" class="w-full h-full object-cover object-center" />

    <!--Overlay on the image (gray filter - turn up and down as suited)-->
    <div class="absolute inset-0 bg-gray-800/40 pointer-events-none"></div>

    <!-- our hero title -->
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
  </div>
</template>
