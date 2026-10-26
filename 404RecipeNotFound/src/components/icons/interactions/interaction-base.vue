<script setup lang="ts">
defineProps({
  countOfInteractions: {
    type: Number,
  },
})
</script>

<template>
  <div class="flex flex-row gap-x-1">
    <slot />>
    <p>{{ countOfInteractions ?? 0 }}</p>
  </div>
</template>
