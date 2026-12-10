<script setup lang="ts">
import { RouterLink, useRoute } from 'vue-router'

const route = useRoute()

defineProps<{
  label: string
  routeName?: string // Now optional
  params?: Record<string, string | number> // Now optional
  query?: Record<string, string | number | undefined>
  //swap the current history entry instead of adding one, so the back button skips it
  replace?: boolean
}>()
</script>

<template>
  <RouterLink
    :to="{
      name: routeName || (route.name as string),
      params: params || route.params,
      query,
    }"
    :replace="replace"
    class="py-1 px-3 rounded-lg md:w-auto w-full h-8 md:text-(--colour-accents) max-md:bg-(--colour-accents) text-(--accent-text-colour) hover:cursor-pointer md:hover:underline"
  >
    {{ label }}
  </RouterLink>
</template>
