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
      <i-mdi-star-outline class="text-(--colour-accents) group-hover:hidden" />
      <i-mdi-star class="hidden text-blue-600 group-hover:block" />
    </div>
  </interactionBase>
</template>
