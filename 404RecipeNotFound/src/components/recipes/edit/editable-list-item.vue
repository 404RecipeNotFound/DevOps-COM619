<script setup lang="ts">
import RecipeStepNumber from '@/components/recipes/recipe-step-number.vue'

//one row of an editable recipe list - the fields go in the slot, this adds the number and the move/delete buttons
defineProps<{
  meta: string | number
  //read out by screen readers on the buttons, e.g. "Move Brown the butter up"
  label: string
  isFirst: boolean
  isLast: boolean
}>()

//shared look for the three icon buttons
const buttonClass =
  'flex items-center justify-center size-8 rounded-full hover:cursor-pointer hover:bg-divider disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent'

const emit = defineEmits<{
  (e: 'move-up'): void
  (e: 'move-down'): void
  (e: 'remove'): void
}>()
</script>

<template>
  <!--on mobile the number and buttons share the top row so the fields get the full width underneath,
  on desktop it's number | fields | buttons-->
  <li
    class="flex flex-row flex-wrap w-full h-auto justify-start items-center gap-3 p-3 rounded-lg border border-(--colour-header-border) md:flex-nowrap md:items-start"
  >
    <RecipeStepNumber :value="meta" />
    <div class="flex flex-col order-last w-full min-w-0 gap-y-3 md:order-none md:w-auto md:grow">
      <slot />
    </div>
    <div
      class="flex flex-row ml-auto items-center gap-1 text-(--colour-accents) md:flex-col md:ml-0"
    >
      <button
        type="button"
        :class="buttonClass"
        :disabled="isFirst"
        :aria-label="`Move ${label} up`"
        title="Move up"
        @click="emit('move-up')"
      >
        <i-lucide-chevron-up class="size-4" />
      </button>
      <button
        type="button"
        :class="buttonClass"
        :disabled="isLast"
        :aria-label="`Move ${label} down`"
        title="Move down"
        @click="emit('move-down')"
      >
        <i-lucide-chevron-down class="size-4" />
      </button>
      <button
        type="button"
        :class="[buttonClass, 'text-red-700 dark:text-red-400']"
        :aria-label="`Delete ${label}`"
        title="Delete"
        @click="emit('remove')"
      >
        <i-lucide-trash-2 class="size-4" />
      </button>
    </div>
  </li>
</template>
