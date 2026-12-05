<script setup lang="ts">
//a single number on the stats page, e.g. total likes, with its icon and a short line underneath
defineProps<{
  label: string
  value: number
  note?: string
}>()

const format = (n: number) => n.toLocaleString('en-GB')
</script>

<template>
  <div
    class="flex flex-col gap-y-1 rounded-xl border border-(--colour-header-border) bg-(--tile-colour) px-4 py-3"
  >
    <span class="flex flex-row items-center gap-x-1.5 font-body text-xs text-(--colour-text-muted)">
      <span class="text-(--colour-accents)"><slot name="icon" /></span>
      {{ label }}
    </span>
    <span class="font-body font-semibold text-2xl text-(--colour-text)">{{ format(value) }}</span>
    <span v-if="note" class="font-body text-[0.65rem] text-(--colour-text-muted)">{{ note }}</span>
  </div>
</template>
