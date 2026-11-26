<script setup lang="ts">
//same as labelled-input, but for longer text like descriptions and recipe steps
const model = defineModel<string>({ default: '' })

withDefaults(
  defineProps<{
    label?: string
    placeholder?: string
    hint?: string
    rows?: number
    maxlength?: number
    id?: string
  }>(),
  {
    label: '',
    placeholder: '',
    hint: '',
    rows: 4,
    maxlength: undefined,
    id: undefined,
  },
)
</script>

<template>
  <label class="flex flex-col gap-y-1.5">
    <span v-if="label" class="auth-label">{{ label }}</span>
    <textarea
      :id="id"
      v-model="model"
      :rows="rows"
      :placeholder="placeholder"
      :maxlength="maxlength"
      class="auth-input resize-y"
    />
    <span v-if="hint" class="font-body text-[0.65rem] text-(--colour-text-muted)">
      {{ hint }}
    </span>
  </label>
</template>
