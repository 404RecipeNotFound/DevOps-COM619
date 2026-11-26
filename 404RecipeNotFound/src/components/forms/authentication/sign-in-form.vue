<script setup lang="ts">
import headingText from '@/components/text/heading-text.vue'
import labelledInput from '@/components/forms/inputs/labelled-input.vue'
import labelledPasswordInput from '@/components/forms/inputs/labelled-password-input.vue'
import formSubmitButton from '@/components/forms/buttons/form-submit-button.vue'
import formError from '@/components/forms/alerts/form-error.vue'
import formSwitchPrompt from '@/components/forms/navigation/form-switch-prompt.vue'
import { useSignIn } from '@/composables/use-sign-in'

defineEmits<{
  (e: 'switch-to-sign-up'): void
}>()

const { username, password, error, loading, submit } = useSignIn()
</script>

<template>
  <div class="flex flex-col w-full">
    <headingText
      heading-text="Welcome back"
      class="text-3xl text-(--colour-accents) mb-2"
    />
    <p class="font-body text-xs text-(--colour-text-muted) mb-6">
      Sign in to find your favourites and pick up where you left off.
    </p>

    <form class="flex flex-col gap-y-4" novalidate @submit.prevent="submit">
      <labelledInput
        v-model="username"
        label="Username"
        placeholder="Enter your username"
        autocomplete="username"
      />

      <labelledPasswordInput
        v-model="password"
        placeholder="Enter your password"
        autocomplete="current-password"
      />

      <formError :error="error" />

      <formSubmitButton label="Sign in" :loading="loading" />
    </form>

    <formSwitchPrompt
      prompt="New here?"
      action-text="Sign up"
      @switch="$emit('switch-to-sign-up')"
    />
  </div>
</template>
