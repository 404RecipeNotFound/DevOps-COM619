<script setup lang="ts">
import layout from '@/components/layouts/main-layout.vue'
import hero from '@/components/heros/main-page-hero.vue'
</script>

<template>
  <layout>
    <template #content>
      <hero />
      <div class="flex flex-1 w-full grow">Recipes</div>
    </template>
  </layout>
</template>
