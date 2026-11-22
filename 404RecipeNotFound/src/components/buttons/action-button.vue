<script setup lang="ts">
const props = defineProps<{
  label: string
  action?: () => void | Promise<void>
}>()

const emit = defineEmits<{
  (e: 'click'): void
}>()

const handleClick = async () => {
  if (props.action) {
    await props.action()
  }
  emit('click')
}
</script>

<template>
  <button
    type="button"
    class="py-1 px-3 rounded-lg md:w-auto w-full h-8 md:text-(--colour-accents) max-md:bg-(--colour-accents) text-(--accent-text-colour) hover:cursor-pointer md:hover:underline flex items-center justify-center text-center"
    @click="handleClick"
  >
    {{ label }}
  </button>
</template>
