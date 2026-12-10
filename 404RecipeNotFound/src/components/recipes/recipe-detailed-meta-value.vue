<script setup lang="ts">
import HeadingText from '../text/heading-text.vue'
import RecipeStepNumber from './recipe-step-number.vue'

defineProps<{
  meta: string | number
  header: string
  body?: string
}>()
</script>
<template>
  <li class="flex flex-row w-full h-auto min-h-16 justify-start items-start gap-x-3">
    <!--meta data area-->
    <RecipeStepNumber :value="meta" />
    <!--Body area-->
    <div class="flex flex-col w-full min-w-0 h-auto gap-y-2 wrap-break-word">
      <HeadingText
        :heading-number="3"
        :heading-text="header"
        class="text-(--colour-accents) text-xl"
      />
      <p class="text-(--colour-text-muted) font-body">{{ body }}</p>
    </div>
  </li>
</template>
