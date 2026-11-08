<script setup lang="ts">
import HeadingText from '../text/heading-text.vue'

defineProps<{
  meta: string | number
  header: string
  body?: string
}>()
</script>
<template>
  <li class="flex flex-row w-full h-auto min-h-16 justify-start items-start gap-x-3">
    <!--meta data area-->
    <div class="flex flex-col size-10 justify-center items-center bg-divider rounded-full">
      <span class="justify-center text-center items-center text-(--colour-accents)">
        {{ meta }}
      </span>
    </div>
    <!--Body area-->
    <div class="flex flex-col w-full h-auto gap-y-2">
      <HeadingText
        :heading-number="3"
        :heading-text="header"
        class="text-(--colour-accents) text-xl"
      />
      <p class="text-(--colour-text-muted) font-body">{{ body }}</p>
    </div>
  </li>
</template>
