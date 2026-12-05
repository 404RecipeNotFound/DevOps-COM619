<script setup lang="ts">
import { useSlots } from 'vue'

//put an icon in the slot to show that instead of the label, the label is then used as the aria-label and tooltip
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

const iconOnly = !!useSlots().default
</script>

<template>
  <button
    type="submit"
    :disabled="loading"
    :aria-label="iconOnly ? (loading ? loadingLabel : label) : undefined"
    :title="iconOnly ? label : undefined"
    class="mt-2 py-2.5 px-3 rounded-lg bg-(--colour-accents) text-(--accent-text-colour) font-body text-xs hover:cursor-pointer disabled:opacity-60"
  >
    <slot>{{ loading ? loadingLabel : label }}</slot>
  </button>
</template>
