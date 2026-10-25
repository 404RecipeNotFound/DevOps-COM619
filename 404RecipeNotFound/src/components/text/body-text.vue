<script setup lang="ts">
defineProps({
  bodyText: {
    type: String,
    required: true,
  },
})
</script>

<template>
  <section class="font-body">{{ bodyText }}</section>
</template>
