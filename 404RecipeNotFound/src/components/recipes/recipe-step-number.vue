<script setup lang="ts">
defineProps<{
  value: string | number
}>()
</script>
<template>
  <div class="flex flex-col size-10 shrink-0 justify-center items-center bg-divider rounded-full">
    <span class="justify-center text-center items-center text-(--colour-accents)">
      {{ value }}
    </span>
  </div>
</template>
