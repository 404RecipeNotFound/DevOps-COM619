<script setup lang="ts">
import logo from '@/components/icons/app-logo.vue'
import headingText from '@/components/text/heading-text.vue'
</script>

<template>
  <div class="flex flex-row items-center justify-center w-auto h-auto gap-x-1 py-3 px-2">
    <logo class="size-8" />
    <headingText :heading-text="$t('app.name')" />
  </div>
</template>
