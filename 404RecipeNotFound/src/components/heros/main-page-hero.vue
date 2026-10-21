<script setup lang="ts">
import heroImage from '@/assets/images/cake-hero.jpg'
import logo from '@/components/icons/app-logo.vue'
import HeadingText from '../text/heading-text.vue'
</script>

<template>
  <div class="relative w-full aspect-video max-h-128 overflow-hidden">
    <!-- Our hero image - refactor later into carousel -->
    <img
      :src="heroImage"
      alt="Delicious food sample"
      class="w-full h-full object-cover object-center"
    />

    <!--Overlay on the image (gray filter)-->
    <div class="absolute inset-0 bg-gray-800/40 pointer-events-none"></div>

    <!-- our hero title -->
    <div class="absolute inset-0 flex flex-row py-12 px-6 text-gray-50">
      <logo />
      <heading-text
        :heading-text="$t('app.name')"
        class="text-4xl md:text-5xl tracking-tight drop-shadow-md"
      />
    </div>
  </div>
</template>
