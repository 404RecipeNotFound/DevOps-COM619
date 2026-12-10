<script setup lang="ts">
import labelledInput from '@/components/forms/inputs/labelled-input.vue'
import formSubmitButton from '@/components/forms/buttons/form-submit-button.vue'
import formError from '@/components/forms/alerts/form-error.vue'
import actionButton from '@/components/buttons/action-button.vue'
import { useCommentForm, COMMENT_MAX_LENGTH } from '@/composables/use-comments'

//used for both writing a new comment and editing an existing one
//the submit button shows a send icon, pass a different one in the submit-icon slot (e.g. a tick for saving an edit)
const props = withDefaults(
  defineProps<{
    //called with the trimmed comment once it's valid, if it throws the message is shown under the box
    action: (body: string) => Promise<void>
    label?: string
    placeholder?: string
    submitLabel?: string
    initialBody?: string
    //empty the box after a successful submit, for new comments
    clearOnSubmit?: boolean
    //show a cancel button next to submit, for editing
    cancellable?: boolean
  }>(),
  {
    label: 'Comment',
    placeholder: 'Share your thoughts...',
    submitLabel: 'Post comment',
    initialBody: '',
    clearOnSubmit: false,
    cancellable: false,
  },
)

defineEmits<{
  (e: 'cancel'): void
}>()

const { body, error, loading, submit } = useCommentForm(props.action, {
  initialBody: props.initialBody,
  clearOnSubmit: props.clearOnSubmit,
})
</script>

<template>
  <form class="flex flex-col gap-y-3" novalidate @submit.prevent="submit">
    <labelledInput
      v-model="body"
      type="textarea"
      :label="label"
      :placeholder="placeholder"
      :maxlength="COMMENT_MAX_LENGTH"
      :hint="`${body.length}/${COMMENT_MAX_LENGTH}`"
    />

    <formError :error="error" />

    <div class="flex flex-row items-center justify-end gap-x-2">
      <actionButton
        v-if="cancellable"
        variant="link"
        label="Cancel"
        :disabled="loading"
        @click="$emit('cancel')"
      >
        <i-lucide-x class="size-4" />
      </actionButton>
      <formSubmitButton
        :label="submitLabel"
        :loading="loading"
        loading-label="Saving..."
        class="mt-0! px-4"
      >
        <i-lucide-loader-circle v-if="loading" class="size-4 animate-spin" />
        <slot v-else name="submit-icon">
          <i-lucide-send class="size-4" />
        </slot>
      </formSubmitButton>
    </div>
  </form>
</template>
