<script setup lang="ts">
import logoWithName from '@/components/icons/app-logo-with-name.vue'
</script>

<template>
  <header class="flex flex-row border-b px-6 py-4 shadow-xs custom-header">
    <nav class="flex flex-row items-center w-full h-full justify-between">
      <logoWithName class="text-(--colour-accents)" />
      <slot />
    </nav>
  </header>
</template>
