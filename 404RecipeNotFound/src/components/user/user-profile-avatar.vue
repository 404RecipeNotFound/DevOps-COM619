<script setup lang="ts">
import { computed } from 'vue'
import image from '@/assets/images/avatar.jpg'

const props = defineProps({
  name: {
    type: String,
    required: true,
  },
  size: {
    type: String,
    default: 'md', // 'sm', 'md', 'lg'
  },
})

const sizeClasses = computed(() => {
  switch (props.size) {
    case 'sm':
      return 'w-8 h-8 text-xs'
    case 'lg':
      return 'w-12 h-12 text-base'
    case 'md':
    default:
      return 'w-10 h-10 text-sm'
  }
})
</script>

<template>
  <div
    class="relative inline-flex items-center justify-center shrink-0 rounded-full overflow-hidden border border-(--colour-header-border) bg-(--colour-background)"
    :class="sizeClasses"
  >
    <img :src="image" :alt="name" class="w-full h-full object-cover object-center" />
    <span class="font-meta font-bold text-(--colour-text)">
      {{ name }}
    </span>
  </div>
</template>
