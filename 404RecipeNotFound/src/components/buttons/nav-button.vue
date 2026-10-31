<script setup lang="ts">
import { RouterLink } from 'vue-router'

defineProps<{
  label: string
  routeName: string
  params?: Record<string, string | number>
}>()
</script>

<template>
  <RouterLink
    :to="{ name: routeName, params }"
    class="py-1 px-3 rounded-lg md:w-auto w-full h-8 md:text-(--colour-accents) max-md:bg-(--colour-accents) text-(--accent-text-colour) hover:cursor-pointer md:hover:underline"
  >
    {{ label }}
  </RouterLink>
</template>
