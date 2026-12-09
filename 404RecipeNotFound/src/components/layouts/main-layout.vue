<script setup lang="ts">
// Import the component from the components folder
import mainHeader from '@/components/headers/main-header.vue'
import appFooter from '@/components/footers/footer.vue'
</script>

<template>
  <div
    class="flex flex-col w-full min-h-screen overflow-x-clip"
  >
    <mainHeader />
    <main class="flex flex-col flex-1 size-full custom-background-soft overflow-y-scroll">
      <slot name="content" />
    </main>
    <appFooter/>
  </div>
</template>
