<script setup lang="ts">
import interactionBase from '@/components/icons/interactions/interaction-base.vue'

defineProps({
  count: {
    type: Number,
    required: true,
  },
})
</script>

<template>
  <interactionBase :count-of-interactions="count"><i-lucide-heart /></interactionBase>
</template>
