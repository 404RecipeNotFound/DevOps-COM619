<script setup lang="ts">
import { watch, onBeforeUnmount } from 'vue'

//a message that appears over the page, then fades away by itself, e.g. <success-banner v-model="success" />
//the message is cleared once it's been shown, so it never comes back on its own
const message = defineModel<string>({ required: true })

const props = withDefaults(defineProps<{ duration?: number }>(), { duration: 4000 })

let timer: ReturnType<typeof setTimeout> | undefined

watch(
  message,
  (text) => {
    clearTimeout(timer)
    if (text) timer = setTimeout(() => (message.value = ''), props.duration)
  },
  { immediate: true },
)
onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <!--the output is always on the page, as screen readers only announce changes inside one that's already there.
  under the header on desktop, at the bottom on mobile where it would cover the icons on the hero-->
  <output
    class="fixed inset-x-0 bottom-6 z-50 flex justify-center px-4 pointer-events-none md:top-26 md:bottom-auto"
  >
    <Transition
      enter-active-class="transition-opacity duration-300"
      enter-from-class="opacity-0"
      leave-active-class="transition-opacity duration-700"
      leave-to-class="opacity-0"
    >
      <span
        v-if="message"
        class="flex flex-row items-center gap-x-2 rounded-lg bg-green-500 px-5 py-3 font-body text-sm font-semibold text-green-50 shadow-lg"
      >
        <i-lucide-circle-check class="size-5 shrink-0" aria-hidden="true" />
        {{ message }}
      </span>
    </Transition>
  </output>
</template>
