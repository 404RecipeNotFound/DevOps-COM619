<script setup lang="ts">
import headingText from '@/components/text/heading-text.vue'
import labelledInput from '@/components/forms/inputs/labelled-input.vue'
import emailInput from '@/components/forms/inputs/email-input.vue'
import labelledPasswordInput from '@/components/forms/inputs/labelled-password-input.vue'
import formSubmitButton from '@/components/forms/buttons/form-submit-button.vue'
import formError from '@/components/forms/alerts/form-error.vue'
import formSwitchPrompt from '@/components/forms/navigation/form-switch-prompt.vue'
import { useSignUp } from '@/composables/use-sign-up'
import { PASSWORD_HINT } from '@/auth'

defineEmits<{
  (e: 'switch-to-sign-in'): void
}>()

const { username, email, password, confirmPassword, agreedToPolicies, error, loading, submit } =
  useSignUp()
</script>

<template>
  <div class="flex flex-col w-full">
    <headingText heading-text="Join the table" class="text-3xl text-(--colour-accents) mb-2" />
    <p class="font-body text-xs text-(--colour-text-muted) mb-6">
      Create an account to save your favourites and share a little kitchen inspiration.
    </p>

    <form class="flex flex-col gap-y-4" novalidate @submit.prevent="submit">
      <labelledInput
        v-model="username"
        label="Username"
        placeholder="Choose a username"
        autocomplete="username"
      />

      <emailInput v-model="email" />

      <labelledPasswordInput
        v-model="password"
        label="Password"
        placeholder="Create a password"
        autocomplete="new-password"
        :hint="PASSWORD_HINT"
      />

      <labelledPasswordInput
        v-model="confirmPassword"
        label="Confirm password"
        placeholder="Re-enter your password"
        autocomplete="new-password"
      />

      <!--agreeing to the two documents, not consent to all data processing. the links open in a new tab
      so what's been typed here isn't lost-->
      <label class="flex flex-row items-start gap-x-2 font-body text-xs text-(--colour-text)">
        <input
          v-model="agreedToPolicies"
          type="checkbox"
          class="mt-0.5 size-4 shrink-0 accent-(--colour-accents) hover:cursor-pointer"
        />
        <span>
          I agree to the
          <RouterLink
            :to="{ name: 'guest.privacy-policy' }"
            target="_blank"
            class="underline text-(--colour-accents)"
            >Privacy Policy</RouterLink
          >
          and
          <RouterLink
            :to="{ name: 'guest.terms-of-use' }"
            target="_blank"
            class="underline text-(--colour-accents)"
            >Terms of Use</RouterLink
          >
        </span>
      </label>

      <formError :error="error" />

      <formSubmitButton label="Create account" :loading="loading" />
    </form>

    <formSwitchPrompt
      prompt="Already have an account?"
      action-text="Sign in"
      @switch="$emit('switch-to-sign-in')"
    />
  </div>
</template>
