<script setup lang="ts">
import { useId } from 'vue'

const model = defineModel<string>({ default: '' })

//type="textarea" swaps the input for a multi-line textarea, rows sets how tall it starts
withDefaults(
  defineProps<{
    label?: string
    type?: string
    placeholder?: string
    autocomplete?: string
    hint?: string
    id?: string
    maxlength?: number
    rows?: number
    //offered as they type, but anything can still be entered
    suggestions?: string[]
  }>(),
  {
    label: '',
    type: 'text',
    placeholder: '',
    autocomplete: 'off',
    hint: '',
    id: undefined,
    maxlength: undefined,
    rows: 3,
    suggestions: () => [],
  },
)

const suggestionsId = useId()
</script>

<template>
  <label class="flex flex-col gap-y-1.5">
    <span v-if="label" class="auth-label">{{ label }}</span>
    <textarea
      v-if="type === 'textarea'"
      :id="id"
      v-model="model"
      :placeholder="placeholder"
      :autocomplete="autocomplete"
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
      :autocomplete="autocomplete"
      :maxlength="maxlength"
      :list="suggestions.length ? suggestionsId : undefined"
      class="auth-input"
    />
    <datalist v-if="suggestions.length" :id="suggestionsId">
      <option v-for="suggestion in suggestions" :key="suggestion" :value="suggestion" />
    </datalist>
    <span v-if="hint" class="font-body text-[0.65rem] text-(--colour-text-muted)">
      {{ hint }}
    </span>
  </label>
</template>
