<script setup lang="ts">
import interactionBase from '@/components/icons/interactions/interaction-base.vue'

//leave the count out when it isn't known, e.g. for signed out visitors
defineProps({
  count: {
    type: Number,
    default: undefined,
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
