<script setup lang="ts">
import HeadingText from '@/components//text/heading-text.vue'

defineProps<{
  header: string
  helper: string
}>()
</script>
<template>
  <div class="flex flex-row w-full h-full gap-x-5 py-8">
    <div class="flex flex-col w-64 gap-y-3">
      <heading-text
        :heading-number="2"
        :heading-text="header"
        class="text-(--colour-accents) text-3xl"
      />
      <p class="font-body text-(--colour-text-muted) text-sm">{{ helper }}</p>
    </div>
    <ul class="flex flex-col w-full h-full gap-x-3 gap-y-3">
      <slot />
    </ul>
  </div>
</template>
