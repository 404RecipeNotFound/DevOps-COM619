<script setup lang="ts">
import passwordInput from '@/components/forms/authentication/password-input.vue'

const model = defineModel<string>({ required: true })

withDefaults(
  defineProps<{
    label?: string
    placeholder?: string
    autocomplete?: string
    hint?: string
  }>(),
  {
    label: 'Password',
    placeholder: '',
    autocomplete: 'current-password',
    hint: '',
  },
)
</script>

<template>
  <label class="flex flex-col gap-y-1.5">
    <span v-if="label" class="auth-label">{{ label }}</span>
    <passwordInput
      v-model="model"
      :placeholder="placeholder"
      :autocomplete="autocomplete"
    />
    <span v-if="hint" class="font-body text-[0.65rem] text-(--colour-text-muted)">
      {{ hint }}
    </span>
  </label>
</template>
