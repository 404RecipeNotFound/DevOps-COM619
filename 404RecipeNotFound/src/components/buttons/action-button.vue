<script setup lang="ts">
import { useSlots } from 'vue'

export type ActionButtonVariant = 'default' | 'link' | 'danger'

//default is the header style (a link on desktop, a filled button on mobile)
//link and danger are small text buttons, e.g. the edit and delete buttons on a comment
//put an icon in the slot to show that instead of the label, the label is then used as the aria-label and tooltip
const props = withDefaults(
  defineProps<{
    label: string
    action?: () => void | Promise<void>
    variant?: ActionButtonVariant
  }>(),
  {
    action: undefined,
    variant: 'default',
  },
)

const emit = defineEmits<{
  (e: 'click'): void
}>()

const iconOnly = !!useSlots().default

const variantClasses: Record<ActionButtonVariant, string> = {
  default:
    'py-1 px-3 rounded-lg md:w-auto w-full h-8 md:text-(--colour-accents) max-md:bg-(--colour-accents) text-(--accent-text-colour) md:hover:underline',
  link: 'font-body text-xs text-(--colour-accents) underline-offset-2 hover:underline',
  danger: 'font-body text-xs text-red-700 underline-offset-2 hover:underline',
}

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
    class="hover:cursor-pointer flex items-center justify-center text-center disabled:opacity-60 disabled:cursor-not-allowed"
    :class="[
      variantClasses[variant],
      iconOnly && 'p-1.5 rounded-lg hover:bg-(--colour-background)',
    ]"
    :aria-label="iconOnly ? label : undefined"
    :title="iconOnly ? label : undefined"
    @click="handleClick"
  >
    <slot>{{ label }}</slot>
  </button>
</template>
