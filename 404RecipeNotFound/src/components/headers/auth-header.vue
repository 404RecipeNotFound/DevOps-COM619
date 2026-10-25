<script setup lang="ts">
import { RouterLink } from 'vue-router'
import headerBase from '@/components/headers/header-base.vue'
</script>

<template>
  <headerBase>
    <RouterLink
      :to="{ name: 'guest.home' }"
      class="flex flex-row items-center gap-x-1.5 font-body text-xs text-(--colour-accents) hover:underline"
    >
      <svg viewBox="0 0 24 24" class="size-3.5" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M19 12H5M12 19l-7-7 7-7" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
      Back to recipes
    </RouterLink>
  </headerBase>
</template>
