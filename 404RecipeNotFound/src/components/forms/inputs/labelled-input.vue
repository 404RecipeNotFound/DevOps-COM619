<script setup lang="ts">
const model = defineModel<string>({ default: '' })

withDefaults(
  defineProps<{
    label?: string
    type?: string
    placeholder?: string
    autocomplete?: string
    hint?: string
    id?: string
  }>(),
  {
    label: '',
    type: 'text',
    placeholder: '',
    autocomplete: 'off',
    hint: '',
    id: undefined,
  },
)
</script>

<template>
  <label class="flex flex-col gap-y-1.5">
    <span v-if="label" class="auth-label">{{ label }}</span>
    <input
      :id="id"
      v-model="model"
      :type="type"
      :placeholder="placeholder"
      :autocomplete="autocomplete"
      class="auth-input"
    />
    <span v-if="hint" class="font-body text-[0.65rem] text-(--colour-text-muted)">
      {{ hint }}
    </span>
  </label>
</template>
