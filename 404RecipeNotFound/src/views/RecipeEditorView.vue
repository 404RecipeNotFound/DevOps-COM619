<script setup lang="ts">
import layout from '@/components/layouts/main-layout.vue'
import hero from '@/components/heros/recipe-hero.vue'
</script>

<template>
  <layout>
    <template #content>
      <hero hero-text="My Recipe" />
    </template>
  </layout>
</template>
