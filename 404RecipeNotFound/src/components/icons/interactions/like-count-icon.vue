<script setup lang="ts">
import { useInteraction } from '@/composables/use-interaction.ts'
import interactionBase from '@/components/icons/interactions/interaction-base.vue'

const props = defineProps<{
  //left out when it isn't known, e.g. signed out, to show just the icon
  count?: number
  //whether the signed in user already likes it
  active?: boolean
  //saves the like, without it the button only changes on the page
  save?: (active: boolean) => Promise<void>
}>()

const { count, isActive, error, toggle } = useInteraction(props.count, {
  initiallyActive: props.active,
  onToggle: props.save,
})
</script>
<template>
  <button
    type="button"
    @click="toggle"
    :aria-pressed="isActive"
    :aria-label="isActive ? 'Unlike' : 'Like'"
    :title="error || undefined"
    class="cursor-pointer appearance-none bg-transparent border-none p-0 group"
  >
    <interactionBase :count-of-interactions="count">
      <div class="flex items-center transition-colors">
        <i-mdi-heart-outline
          class="text-(--colour-accents)"
          :class="isActive ? 'hidden' : 'group-hover:hidden'"
        />
        <i-mdi-heart
          class="text-red-600"
          :class="isActive ? 'block' : 'hidden group-hover:block'"
        />
      </div>
    </interactionBase>
  </button>
</template>
