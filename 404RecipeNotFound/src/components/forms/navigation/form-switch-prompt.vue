<script setup lang="ts">
defineProps<{
  prompt: string
  actionText: string
}>()

defineEmits<{
  (e: 'switch'): void
}>()
</script>

<template>
  <div
    class="mt-6 pt-5 border-t border-(--colour-header-border) font-body text-xs text-center text-(--colour-text-muted)"
  >
    {{ prompt }}
    <button
      type="button"
      class="text-(--colour-accents) underline hover:cursor-pointer"
      @click="$emit('switch')"
    >
      {{ actionText }}
    </button>
  </div>
</template>
