<script setup lang="ts">
import headingText from '@/components/text/heading-text.vue'
import passwordInput from '@/components/forms/authentication/password-input.vue'
import { useSignUp } from '@/composables/use-sign-up'

defineEmits<{
  (e: 'switch-to-sign-in'): void
}>()

const { name, email, password, confirmPassword, error, loading, submit } = useSignUp()
</script>

<template>
  <div class="flex flex-col w-full">
    <heading-text
      heading-text="Join the table"
      class="text-3xl text-(--colour-accents) mb-2"
    />
    <p class="font-body text-xs text-(--colour-text-muted) mb-6">
      Create an account to save your favourites and share a little kitchen inspiration.
    </p>

    <form class="flex flex-col gap-y-4" novalidate @submit.prevent="submit">
      <label class="flex flex-col gap-y-1.5">
        <span class="auth-label">Name</span>
        <input
          v-model="name"
          type="text"
          autocomplete="name"
          placeholder="Your name"
          class="auth-input"
        />
      </label>

      <label class="flex flex-col gap-y-1.5">
        <span class="auth-label">Email address</span>
        <input
          v-model="email"
          type="email"
          autocomplete="email"
          placeholder="you@example.com"
          class="auth-input"
        />
      </label>

      <label class="flex flex-col gap-y-1.5">
        <span class="auth-label">Password</span>
        <password-input
          v-model="password"
          placeholder="Create a password"
          autocomplete="new-password"
        />
        <span class="font-body text-[0.65rem] text-(--colour-text-muted)">
          Use at least 8 characters, with a letter and a number.
        </span>
      </label>

      <label class="flex flex-col gap-y-1.5">
        <span class="auth-label">Confirm password</span>
        <password-input
          v-model="confirmPassword"
          placeholder="Re-enter your password"
          autocomplete="new-password"
        />
      </label>

      <p v-if="error" role="alert" class="font-body text-xs text-red-700">{{ error }}</p>

      <button
        type="submit"
        :disabled="loading"
        class="mt-2 py-2.5 px-3 rounded-lg bg-(--colour-accents) text-(--accent-text-colour) font-body text-xs hover:cursor-pointer disabled:opacity-60"
      >
        {{ loading ? 'Please wait...' : 'Create account' }}
      </button>
    </form>

    <div
      class="mt-6 pt-5 border-t border-(--colour-header-border) font-body text-xs text-center text-(--colour-text-muted)"
    >
      Already have an account?
      <button
        type="button"
        class="text-(--colour-accents) underline hover:cursor-pointer"
        @click="$emit('switch-to-sign-in')"
      >
        Sign in
      </button>
    </div>
  </div>
</template>
