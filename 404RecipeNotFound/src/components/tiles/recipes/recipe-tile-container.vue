<script setup lang="ts">
import RecipeTile from '@/components/tiles/recipes/recipe-tile.vue'
</script>

<template>
  <ul class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
    <li v-for="n in 10" :key="n" class="h-full">
      <!--placeholder ids until tiles come from the API, mock-user is the id the mock sign in gives you-->
      <RecipeTile
        owner-id="mock-user"
        :recipe-id="`recipe-${n}`"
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
