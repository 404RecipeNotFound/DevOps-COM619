<script setup lang="ts">
//leave the count out to show just the icon, e.g. when it isn't known
defineProps({
  countOfInteractions: {
    type: Number,
    default: undefined,
  },
})
</script>

<template>
  <div class="flex flex-row items-center gap-x-1">
    <slot />
    <span v-if="countOfInteractions !== undefined" class="text-(--colour-text)">{{
      countOfInteractions
    }}</span>
  </div>
</template>
