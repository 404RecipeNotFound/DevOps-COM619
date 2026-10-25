<script setup lang="ts">
import logoWithName from '@/components/icons/app-logo-with-name.vue'
import navButton from '@/components/buttons/nav-button.vue'
</script>

<template>
  <header class="flex flex-row border-b px-6 py-4 shadow-xs custom-header max-w-screen">
    <div class="flex flex-row items-center w-full h-full justify-between">
      <logoWithName class="text-(--colour-accents)" />
      <div class="flex flex-row gap-x-2">
        <navButton label="Placeholder 1" route-name="guest.home">Home</navButton>
        <navButton label="Placeholder 2" route-name="guest.home">Login in</navButton>
      </div>
    </div>
  </header>
</template>
