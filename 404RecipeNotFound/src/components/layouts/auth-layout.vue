<script setup lang="ts">
import authHeader from '@/components/headers/auth-header.vue'
</script>

<template>
  <div class="flex flex-col size-full min-h-screen min-w-screen">
    <authHeader />
    <main class="flex flex-col flex-1 size-full custom-background-soft">
      <slot name="content" />
    </main>
  </div>
</template>
