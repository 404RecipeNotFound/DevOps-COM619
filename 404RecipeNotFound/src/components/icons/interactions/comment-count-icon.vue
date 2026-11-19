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
  <interactionBase :count-of-interactions="count">
    <div class="group flex items-center cursor-pointer transition-colors">
      <i-mdi-comment-outline class="text-(--colour-accents) group-hover:hidden" />
      <i-mdi-comment class="hidden text-gray-400 group-hover:block" />
    </div>
  </interactionBase>
</template>
