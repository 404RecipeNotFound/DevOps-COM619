<script setup lang="ts">
import { useInteraction } from '@/composables/use-interaction.ts'
import interactionBase from '@/components/icons/interactions/interaction-base.vue'

const props = defineProps({
  count: {
    type: Number,
    required: true,
  },
})

const { count, isActive, toggle } = useInteraction(props.count)
</script>

<template>
  <button
    type="button"
    @click="toggle"
    class="cursor-pointer appearance-none bg-transparent border-none p-0 group"
  >
    <interactionBase :count-of-interactions="count">
      <div class="flex items-center transition-colors">
        <!-- Outline icon: visible when inactive, hides on hover or when active -->
        <i-mdi-star-outline
          class="text-(--colour-accents)"
          :class="isActive ? 'hidden' : 'group-hover:hidden'"
        />
        <!-- Filled icon: hidden when inactive (except on hover), always visible when active -->
        <i-mdi-star
          class="text-blue-600"
          :class="isActive ? 'block' : 'hidden group-hover:block'"
        />
      </div>
    </interactionBase>
  </button>
</template>
