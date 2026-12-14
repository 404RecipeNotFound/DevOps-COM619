<script setup lang="ts">
defineProps<{
  error?: string
}>()
</script>

<template>
  <p v-if="error" role="alert" class="font-body text-xs text-red-700 dark:text-red-400">
    {{ error }}
  </p>
</template>
