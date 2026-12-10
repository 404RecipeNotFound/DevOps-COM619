<script setup lang="ts">
defineProps({
  metaHeading: {
    type: String,
    required: true,
  },
  value: {
    type: String,
    required: true,
  },
})
</script>
<template>
  <div class="flex flex-col gap-y-1">
    <span class="text-xs text-(--colour-text-muted) font-meta">{{ metaHeading }}</span>
    <span class="text-lg font-body text-(--colour-accents)">{{ value }}</span>
  </div>
</template>
