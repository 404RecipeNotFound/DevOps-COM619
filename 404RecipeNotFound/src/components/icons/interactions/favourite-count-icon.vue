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
        <i-mdi-star-outline
          class="text-(--colour-accents)"
          :class="isActive ? 'hidden' : 'group-hover:hidden'"
        />
        <i-mdi-star
          class="text-blue-600"
          :class="isActive ? 'block' : 'hidden group-hover:block'"
        />
      </div>
    </interactionBase>
  </button>
</template>
