<script setup lang="ts">
// Props or emits can be added if needed, but for local state:
defineProps<{
  isMenuOpen: boolean
}>()

defineEmits<{
  (e: 'toggle'): void
}>()
</script>

<template>
  <button
    @click="$emit('toggle')"
    type="button"
    class="md:hidden p-2 text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white focus:outline-hidden"
    aria-label="Toggle navigation menu"
    :aria-expanded="isMenuOpen"
  >
    <i-lucide-menu v-if="!isMenuOpen" />
    <i-lucide-x v-else />
  </button>
</template>
