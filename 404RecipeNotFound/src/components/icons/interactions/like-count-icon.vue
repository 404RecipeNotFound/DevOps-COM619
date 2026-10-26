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
      <i-mdi-heart-outline class="text-(--colour-accents) group-hover:hidden" />
      <i-mdi-heart class="hidden text-red-500 group-hover:block" />
    </div>
  </interactionBase>
</template>
