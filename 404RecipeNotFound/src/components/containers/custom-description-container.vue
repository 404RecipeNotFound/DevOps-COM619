<script setup lang="ts">
import { ref } from 'vue'

const props = withDefaults(
  defineProps<{
    defaultOpen?: boolean
    title?: string
  }>(),
  {
    defaultOpen: false,
    title: 'Toggle Text',
  },
)

// Make it reactive using ref, initialized with the prop value
const isOpen = ref(props.defaultOpen)

const toggleOpen = () => {
  isOpen.value = !isOpen.value
}
</script>

<template>
  <div class="w-full flex flex-col transition-all duration-200">
    <!-- Expandable Content -->
    <div class="text-sm grow">
      <p
        class="font-body text-(--colour-text-muted) wrap-break-word transition-all duration-300"
        :class="{ 'line-clamp-5': !isOpen }"
      >
        <slot />
      </p>
    </div>

    <!-- Chevron toggle pinned at the bottom -->
    <div class="flex flex-row justify-center items-center h-auto w-full mt-2">
      <button
        @click="toggleOpen"
        class="flex flex-row items-center justify-center size-6 text-(--colour-accents) border-2 border-(--colour-accents) rounded-full hover:cursor-pointer"
      >
        <i-lucide-chevron-down v-if="!isOpen" class="size-auto" />
        <i-lucide-chevron-up v-if="isOpen" class="size-auto" />
      </button>
    </div>
  </div>
</template>
