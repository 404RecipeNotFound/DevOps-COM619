<script setup lang="ts">
defineProps({
  headingText: {
    type: String,
    required: true,
  },
  headingNumber: {
    type: Number,
    default: 1,
  },
})
</script>

<template>
  <component :is="'h' + headingNumber" class="font-heading">
    {{ headingText }}
  </component>
</template>
