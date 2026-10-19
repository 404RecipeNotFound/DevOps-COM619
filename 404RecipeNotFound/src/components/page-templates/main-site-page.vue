<script setup lang="ts">
// Import the component from the components folder
import MainHeader from '@/components/headers/main-header.vue'
</script>

<template>
  <div class="flex flex-col">
    <MainHeader />
    <div class="size-full grow">
      <slot name="content" />
    </div>
  </div>
</template>
