<script setup lang="ts">
import labelledInput from '@/components/forms/inputs/labelled-input.vue'

const model = defineModel<string>({ default: '' })

withDefaults(
  defineProps<{
    label?: string
    placeholder?: string
    autocomplete?: string
  }>(),
  {
    label: 'Email address',
    placeholder: 'you@example.com',
    autocomplete: 'email',
  },
)
</script>

<template>
  <labelledInput
    v-model="model"
    type="email"
    :label="label"
    :placeholder="placeholder"
    :autocomplete="autocomplete"
  />
</template>
