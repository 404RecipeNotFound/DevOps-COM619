<script setup lang="ts">
import customHero from '@/components/heros/custom-hero.vue'
import HeadingText from '../text/heading-text.vue'

//imageUrl is the recipe's first gallery photo. Without one there's no picture, just the title on a plain bar
defineProps({
  heroText: {
    type: String,
    required: true,
  },
  imageUrl: {
    type: String,
    default: '',
  },
})
</script>

<template>
  <customHero :image-src="imageUrl" :image-alt="heroText" :no-image="!imageUrl">
    <heading-text
      :heading-text="heroText"
      class="min-w-0 wrap-anywhere text-4xl md:text-5xl tracking-tight"
      :class="imageUrl && 'drop-shadow-md'"
    />
    <template v-if="$slots.actions" #actions>
      <slot name="actions" />
    </template>
  </customHero>
</template>
