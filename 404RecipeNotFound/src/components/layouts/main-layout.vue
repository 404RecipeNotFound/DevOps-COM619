<script setup lang="ts">
// Import the component from the components folder
import mainHeader from '@/components/headers/main-header.vue'
</script>

<template>
  <div
    class="flex flex-col size-full min-h-screen min-w-screen max-w-screen overflow-x-hidden overflow-y-scroll"
  >
    <mainHeader />
    <main class="flex flex-col flex-1 size-full custom-background-soft overflow-y-scroll">
      <slot name="content" />
    </main>
  </div>
</template>
