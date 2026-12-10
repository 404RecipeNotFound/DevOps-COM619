<script setup lang="ts">
const model = defineModel<string>({ default: '' })

//type="textarea" swaps the input for a multi-line textarea, rows sets how tall it starts
//autofill is passed to the input's autocomplete attribute. It isn't called autocomplete so linters don't mistake
//this component for a native input and check the value against it
withDefaults(
  defineProps<{
    label?: string
    type?: string
    placeholder?: string
    autofill?: string
    hint?: string
    id?: string
    maxlength?: number
    rows?: number
  }>(),
  {
    label: '',
    type: 'text',
    placeholder: '',
    autofill: 'off',
    hint: '',
    id: undefined,
    maxlength: undefined,
    rows: 3,
  },
)
</script>

<template>
  <label class="flex flex-col gap-y-1.5">
    <span v-if="label" class="auth-label">{{ label }}</span>
    <textarea
      v-if="type === 'textarea'"
      :id="id"
      v-model="model"
      :placeholder="placeholder"
      :autocomplete="autofill"
      :maxlength="maxlength"
      :rows="rows"
      class="auth-input resize-y"
    />
    <input
      v-else
      :id="id"
      v-model="model"
      :type="type"
      :placeholder="placeholder"
      :autocomplete="autofill"
      :maxlength="maxlength"
      class="auth-input"
    />
    <span v-if="hint" class="font-body text-[0.65rem] text-(--colour-text-muted)">
      {{ hint }}
    </span>
  </label>
</template>
