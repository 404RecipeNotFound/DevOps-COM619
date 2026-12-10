<script setup lang="ts">
defineProps({
  countOfInteractions: {
    type: Number,
  },
})
</script>

<template>
  <div class="flex flex-row items-center gap-x-1">
    <slot />
    <span class="text-(--colour-text)">{{ countOfInteractions ?? 0 }}</span>
  </div>
</template>
