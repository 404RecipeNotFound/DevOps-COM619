<script setup lang="ts">
import HeadingText from '@/components//text/heading-text.vue'

defineProps<{
  header: string
  helper: string
}>()
</script>
<template>
  <!--heading above the list on mobile, in a column beside it on desktop-->
  <div class="flex flex-col w-full h-full gap-y-4 py-6 md:flex-row md:gap-x-5 md:py-8">
    <div class="flex flex-col w-full gap-y-2 md:w-64 md:shrink-0 md:gap-y-3">
      <heading-text
        :heading-number="2"
        :heading-text="header"
        class="text-(--colour-accents) text-2xl md:text-3xl"
      />
      <p class="font-body text-(--colour-text-muted) text-sm">{{ helper }}</p>
    </div>
    <ul class="flex flex-col w-full min-w-0 h-full gap-x-3 gap-y-3">
      <slot />
    </ul>
  </div>
</template>
