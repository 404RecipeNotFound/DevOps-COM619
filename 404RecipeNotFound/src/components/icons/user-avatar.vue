<script setup lang="ts">
import { computed } from 'vue'

//size it with classes from wherever it's used, e.g. <user-avatar class="size-8 text-xs" />
//the text size controls how big the initials are when there's no picture
const props = defineProps({
  src: {
    type: String,
    default: '',
  },
  //used for the initials shown when there's no picture, and the alt text unless alt is given
  name: {
    type: String,
    required: true,
  },
  alt: {
    type: String,
    default: undefined,
  },
})

const initials = computed(() =>
  props.name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase(),
)
</script>

<template>
  <span
    class="inline-flex items-center justify-center shrink-0 overflow-hidden rounded-full custom-background"
  >
    <img v-if="src" :src="src" :alt="alt ?? name" class="size-full object-cover" />
    <span v-else class="font-heading text-(--colour-accents)" aria-hidden="true">
      {{ initials }}
    </span>
  </span>
</template>
