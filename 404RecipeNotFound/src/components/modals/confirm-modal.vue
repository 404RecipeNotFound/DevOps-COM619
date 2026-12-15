<script setup lang="ts">
import { nextTick, ref, useId, watch } from 'vue'
import formError from '@/components/forms/alerts/form-error.vue'

//asks the user to confirm something before it happens, e.g. deleting a recipe. Put the details in the slot.
//it doesn't do the action itself: the parent listens for confirm, sets busy while it works, then closes it
//(or shows what went wrong in error, so they can try again or back out)
const props = withDefaults(
  defineProps<{
    open: boolean
    title: string
    confirmLabel?: string
    //shown on the confirm button while busy
    busyLabel?: string
    cancelLabel?: string
    busy?: boolean
    error?: string
    //danger makes the confirm button red, for things that can't be undone
    variant?: 'default' | 'danger'
  }>(),
  {
    confirmLabel: 'Confirm',
    busyLabel: 'Working...',
    cancelLabel: 'Cancel',
    busy: false,
    error: '',
    variant: 'default',
  },
)

const emit = defineEmits<{
  (e: 'confirm'): void
  (e: 'cancel'): void
}>()

const titleId = useId()
const messageId = useId()
const dialog = ref<HTMLDialogElement | null>(null)
const cancelButton = ref<HTMLButtonElement | null>(null)

//nothing can be backed out of halfway, so cancelling waits until the action has finished
const cancel = () => {
  if (!props.busy) emit('cancel')
}

const confirm = () => {
  if (!props.busy) emit('confirm')
}

//a click on the dimmed backdrop lands on the <dialog> itself, a click inside lands on its content
const cancelOnBackdrop = (event: MouseEvent) => {
  if (event.target === dialog.value) cancel()
}

//a native modal <dialog>: the browser dims the page behind it and keeps focus inside it.
//showModal() isn't in every environment (jsdom, which the unit tests use, leaves it out), so it's opened plainly there
const showDialog = () => {
  const element = dialog.value
  if (!element || element.open) return
  if (typeof element.showModal === 'function') element.showModal()
  else element.setAttribute('open', '')
}

//focus starts on cancel, so pressing Enter straight away never does anything that can't be undone.
//afterwards it goes back to whatever opened it, if that's still on the page
let returnFocus: HTMLElement | null = null
watch(
  () => props.open,
  async (open) => {
    if (open) {
      returnFocus = document.activeElement as HTMLElement | null
      await nextTick()
      showDialog()
      cancelButton.value?.focus()
    } else if (returnFocus?.isConnected) {
      returnFocus.focus()
    }
  },
  { immediate: true },
)

const buttonClass =
  'py-2.5 px-4 rounded-lg font-body text-xs whitespace-nowrap hover:cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed'
const confirmClass = {
  default: 'bg-(--colour-accents) text-(--accent-text-colour)',
  danger: 'bg-red-700 text-white',
}
</script>

<template>
  <!--Escape is handled here rather than left to the browser, so the parent's open prop stays the one source of
  truth. The padding is on the inner div, so a click on the dialog element itself is always on the backdrop-->
  <dialog
    v-if="open"
    ref="dialog"
    role="alertdialog"
    :aria-labelledby="titleId"
    :aria-describedby="messageId"
    class="w-full max-w-full mt-auto mb-0 p-0 rounded-t-2xl bg-(--colour-background) shadow-xl backdrop:bg-gray-900/60 md:m-auto md:max-w-md md:rounded-2xl"
    @click="cancelOnBackdrop"
    @keydown.esc.prevent="cancel"
  >
    <div
      class="flex flex-col w-full gap-y-4 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] md:p-6"
    >
      <div class="flex flex-row items-start gap-x-3">
        <span
          v-if="variant === 'danger'"
          class="flex items-center justify-center shrink-0 size-9 rounded-full bg-red-700/10 text-red-700 dark:text-red-400"
          aria-hidden="true"
        >
          <i-lucide-triangle-alert class="size-5" />
        </span>
        <div class="flex flex-col gap-y-1.5 min-w-0">
          <h2 :id="titleId" class="font-heading text-xl text-(--colour-accents)">{{ title }}</h2>
          <div :id="messageId" class="font-body text-sm text-(--colour-text)">
            <slot />
          </div>
        </div>
      </div>

      <form-error :error="error" />

      <div class="grid grid-cols-2 gap-2 md:flex md:justify-end md:gap-3">
        <button
          ref="cancelButton"
          type="button"
          :disabled="busy"
          class="border border-(--colour-header-border) text-(--colour-accents)"
          :class="buttonClass"
          @click="cancel"
        >
          {{ cancelLabel }}
        </button>
        <button
          type="button"
          :disabled="busy"
          :class="[buttonClass, confirmClass[variant]]"
          @click="confirm"
        >
          {{ busy ? busyLabel : confirmLabel }}
        </button>
      </div>
    </div>
  </dialog>
</template>
