<script setup lang="ts">
import customHero from '@/components/heros/custom-hero.vue'
import HeadingText from '../text/heading-text.vue'

defineProps({
  heroText: {
    type: String,
    required: true,
  },
})
</script>

<template>
  <customHero>
    <i-lucide-cooking-pot class="size-16 shrink-0" />
    <heading-text
      :heading-text="heroText"
      class="min-w-0 wrap-anywhere text-4xl md:text-5xl tracking-tight drop-shadow-md"
    />
    <template v-if="$slots.actions" #actions>
      <slot name="actions" />
    </template>
  </customHero>
</template>
