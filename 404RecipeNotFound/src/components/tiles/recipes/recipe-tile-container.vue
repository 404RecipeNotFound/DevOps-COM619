<script setup lang="ts">
import RecipeTile from '@/components/tiles/recipes/recipe-tile.vue'
</script>

<template>
  <ul class="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
    <li v-for="n in 10" :key="n" class="h-full">
      <RecipeTile
        title="Food"
        description="Food is good"
        creator="Harvey"
        :likes="10"
        :favourites="3"
        :comments="5"
      />
    </li>
  </ul>
</template>
