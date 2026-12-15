<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'

//a photo's caption under it in the gallery. Short ones just show, long ones are cut to a few lines with a
//"Show more" button to read the rest
const props = defineProps<{
  caption: string
}>()

const text = ref<HTMLElement>()
const expanded = ref(false)
//only true when the clamped caption has more to show, which depends on how wide the photo is
const overflows = ref(false)
const id = useId()

//compared while clamped, so it measures what's hidden rather than what's on screen once opened
const measure = () => {
  if (expanded.value || !text.value) return
  overflows.value = text.value.scrollHeight > text.value.clientHeight + 1
}

let observer: ResizeObserver | undefined
onMounted(() => {
  measure()
  if (typeof ResizeObserver === 'undefined' || !text.value) return
  observer = new ResizeObserver(measure)
  observer.observe(text.value)
})
onBeforeUnmount(() => observer?.disconnect())

watch(
  () => props.caption,
  async () => {
    expanded.value = false
    await nextTick()
    measure()
  },
)
</script>

<template>
  <figcaption class="flex flex-col items-start gap-y-1">
    <p
      :id="id"
      ref="text"
      class="font-body text-xs sm:text-sm text-(--text-recipe-body) whitespace-pre-line wrap-break-word"
      :class="!expanded && 'line-clamp-3'"
    >
      {{ caption }}
    </p>
    <button
      v-if="overflows || expanded"
      type="button"
      :aria-controls="id"
      :aria-expanded="expanded"
      class="font-body text-xs text-(--colour-accents) hover:underline hover:cursor-pointer"
      @click="expanded = !expanded"
    >
      {{ expanded ? 'Show less' : 'Show more' }}
    </button>
  </figcaption>
</template>
