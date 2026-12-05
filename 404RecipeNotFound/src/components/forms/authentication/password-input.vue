<script setup lang="ts">
import { ref } from 'vue'

const model = defineModel<string>({ required: true })

defineProps({
  id: {
    type: String,
    default: undefined,
  },
  ariaLabel: {
    type: String,
    default: 'Password',
  },
  placeholder: {
    type: String,
    default: '',
  },
  autocomplete: {
    type: String,
    default: 'current-password',
  },
})

const visible = ref(false)
</script>

<template>
  <div class="relative">
    <input
      :id="id"
      v-model="model"
      :type="visible ? 'text' : 'password'"
      :aria-label="ariaLabel"
      :placeholder="placeholder"
      :autocomplete="autocomplete"
      class="auth-input pr-10"
    />
    <button
      type="button"
      class="absolute inset-y-0 right-0 flex items-center px-3 text-(--colour-accents)"
      :aria-label="visible ? 'Hide password' : 'Show password'"
      @click="visible = !visible"
    >
      <i-lucide-eye-off v-if="visible" class="stroke-[1.7]" aria-hidden="true" />
      <i-lucide-eye v-else class="stroke-[1.7]" aria-hidden="true" />
    </button>
  </div>
</template>