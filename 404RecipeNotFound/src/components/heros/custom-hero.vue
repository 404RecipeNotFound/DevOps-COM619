<script setup lang="ts">
import heroImage from '@/assets/images/cake-hero.jpg'
</script>

<template>
  <div class="relative w-full aspect-video max-h-128 overflow-hidden">
    <!-- Our hero image - refactor later into carousel -->
    <img :src="heroImage" alt="Food hero image" class="w-full h-full object-cover object-center" />

    <!--Overlay on the image (gray filter - turn up and down as suited)-->
    <div class="absolute inset-0 bg-gray-800/40 pointer-events-none"></div>

    <!-- our hero title -->
    <div class="absolute inset-0 flex flex-row py-12 px-6 h-full w-full text-gray-50">
      <div class="flex flex-row items-center h-24 gap-x-2">
        <slot />
      </div>
    </div>
  </div>
</template>
