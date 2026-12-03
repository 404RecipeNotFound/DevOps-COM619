<script setup lang="ts">
import headingText from '@/components/text/heading-text.vue'
import labelledInput from '@/components/forms/inputs/labelled-input.vue'
import emailInput from '@/components/forms/inputs/email-input.vue'
import labelledPasswordInput from '@/components/forms/inputs/labelled-password-input.vue'
import formSubmitButton from '@/components/forms/buttons/form-submit-button.vue'
import formError from '@/components/forms/alerts/form-error.vue'
import formSwitchPrompt from '@/components/forms/navigation/form-switch-prompt.vue'
import githubSignInButton from '@/components/forms/buttons/github-sign-in-button.vue'
import { useSignUp } from '@/composables/use-sign-up'

defineEmits<{
  (e: 'switch-to-sign-in'): void
}>()

const { name, email, password, confirmPassword, error, loading, submit } = useSignUp()
</script>

<template>
  <div class="flex flex-col w-full">
    <headingText
      heading-text="Join the table"
      class="text-3xl text-(--colour-accents) mb-2"
    />
    <p class="font-body text-xs text-(--colour-text-muted) mb-6">
      Create an account to save your favourites and share a little kitchen inspiration.
    </p>

    <form class="flex flex-col gap-y-4" novalidate @submit.prevent="submit">
      <labelledInput
        v-model="name"
        label="Name"
        placeholder="Your name"
        autocomplete="name"
      />

      <emailInput v-model="email" />

      <labelledPasswordInput
        v-model="password"
        label="Password"
        placeholder="Create a password"
        autocomplete="new-password"
        hint="Use at least 8 characters, with a letter and a number."
      />

      <labelledPasswordInput
        v-model="confirmPassword"
        label="Confirm password"
        placeholder="Re-enter your password"
        autocomplete="new-password"
      />

      <formError :error="error" />

      <formSubmitButton label="Create account" :loading="loading" />
    </form>

    <githubSignInButton class="mt-4" />

    <formSwitchPrompt
      prompt="Already have an account?"
      action-text="Sign in"
      @switch="$emit('switch-to-sign-in')"
    />
  </div>
</template>
