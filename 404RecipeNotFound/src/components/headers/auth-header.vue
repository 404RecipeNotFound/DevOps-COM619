<script setup lang="ts">
import { RouterLink } from 'vue-router'
import logo from '@/components/icons/app-logo.vue'
</script>

<template>
  <header class="flex flex-row border-b px-6 py-4 shadow-xs custom-header">
    <div class="flex flex-row items-center w-full h-full justify-between">
      <RouterLink
        :to="{ name: 'guest.home' }"
        class="flex flex-row items-center gap-x-2 rounded-lg px-2 py-1.5 custom-background text-(--colour-accents)"
      >
        <logo class="size-5" />
        <span class="font-meta text-xs">{{ $t('app.name') }}</span>
      </RouterLink>

      <RouterLink
        :to="{ name: 'guest.home' }"
        class="flex flex-row items-center gap-x-1.5 font-body text-xs text-(--colour-accents) hover:underline"
      >
        <svg
          viewBox="0 0 24 24"
          class="size-3.5"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
        >
          <path d="M19 12H5M12 19l-7-7 7-7" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
        Back to recipes
      </RouterLink>
    </div>
  </header>
</template>
