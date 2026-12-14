<script setup lang="ts">
//small pills showing the owner whether a recipe is still a draft and who can see it
defineProps<{
  isDraft: boolean
  isPublic: boolean
}>()

const pillClass =
  'inline-flex flex-row items-center gap-x-1 rounded-full border border-(--colour-header-border) px-2 py-0.5 font-meta text-[0.65rem] text-(--colour-text-muted)'
</script>

<template>
  <span class="flex flex-row flex-wrap items-center gap-1.5">
    <span v-if="isDraft" :class="[pillClass, 'text-(--colour-accents)']">
      <i-lucide-pencil-line class="size-3" />
      Draft
    </span>
    <span :class="pillClass">
      <i-lucide-globe v-if="isPublic" class="size-3" />
      <i-lucide-lock v-else class="size-3" />
      {{ isPublic ? 'Public' : 'Private' }}
    </span>
  </span>
</template>
