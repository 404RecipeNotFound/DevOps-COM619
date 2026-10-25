<script setup lang="ts">
import { ref } from 'vue'

const model = defineModel<string>({ required: true })

defineProps({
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
      v-model="model"
      :type="visible ? 'text' : 'password'"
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
      <!-- eye icon, with a line through it when the password is showing -->
      <svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" stroke-linejoin="round" />
        <circle cx="12" cy="12" r="3" />
        <path v-if="visible" d="M3 3l18 18" stroke-linecap="round" />
      </svg>
    </button>
  </div>
</template>
