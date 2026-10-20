<script setup lang="ts">
defineProps({
  metaText: {
    type: String,
    required: true,
  },
})
</script>

<template>
  <small class="font-meta">{{ metaText }}</small>
</template>
