<script setup lang="ts">
import labelledInput from '@/components/forms/inputs/labelled-input.vue'

const model = defineModel<string>({ default: '' })

withDefaults(
  defineProps<{
    label?: string
    placeholder?: string
    autofill?: string
  }>(),
  {
    label: 'Email address',
    placeholder: 'you@example.com',
    autofill: 'email',
  },
)
</script>

<template>
  <labelledInput
    v-model="model"
    type="email"
    :label="label"
    :placeholder="placeholder"
    :autofill="autofill"
  />
</template>
