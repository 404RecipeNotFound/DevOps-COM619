<script setup lang="ts">
withDefaults(
  defineProps<{
    label: string
    loading?: boolean
    loadingLabel?: string
  }>(),
  {
    loading: false,
    loadingLabel: 'Please wait...',
  },
)
</script>

<template>
  <button
    type="submit"
    :disabled="loading"
    class="mt-2 py-2.5 px-3 rounded-lg bg-(--colour-accents) text-(--accent-text-colour) font-body text-xs hover:cursor-pointer disabled:opacity-60"
  >
    {{ loading ? loadingLabel : label }}
  </button>
</template>
