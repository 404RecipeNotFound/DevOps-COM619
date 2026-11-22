<script setup lang="ts">
import { computed } from 'vue'
import { useTheme } from '@/composables/use-theme'

const { theme, toggleTheme } = useTheme()

const isDark = computed(() => theme.value === 'dark')
//label describes what clicking does, not the current state
const label = computed(() => (isDark.value ? 'Switch to light mode' : 'Switch to dark mode'))
</script>

<template>
  <button
    type="button"
    class="flex items-center gap-x-2 rounded-lg p-2 max-md:w-full max-md:h-8 max-md:justify-center max-md:border max-md:border-(--colour-accents) text-(--colour-accents) hover:bg-(--colour-header-border) hover:cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-(--colour-accents)"
    :aria-label="label"
    :title="label"
    @click="toggleTheme"
  >
    <i-lucide-sun v-if="isDark" class="size-5" />
    <i-lucide-moon v-else class="size-5" />
    <!-- text only on mobile, where the button sits in the hamburger menu -->
    <span class="md:hidden text-sm font-body">{{ isDark ? 'Light mode' : 'Dark mode' }}</span>
  </button>
</template>
