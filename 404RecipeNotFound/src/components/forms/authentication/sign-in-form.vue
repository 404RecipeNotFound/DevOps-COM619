<script setup lang="ts">
import headingText from '@/components/text/heading-text.vue'
import passwordInput from '@/components/forms/authentication/password-input.vue'
import { useSignIn } from '@/composables/use-sign-in'

defineEmits<{
  (e: 'switch-to-sign-up'): void
}>()

const { email, password, error, loading, submit } = useSignIn()
</script>

<template>
  <div class="flex flex-col w-full">
    <heading-text
      heading-text="Welcome back"
      class="text-3xl text-(--colour-accents) mb-2"
    />
    <p class="font-body text-xs text-(--colour-text-muted) mb-6">
      Sign in to find your favourites and pick up where you left off.
    </p>

    <form class="flex flex-col gap-y-4" novalidate @submit.prevent="submit">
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
          placeholder="Enter your password"
          autocomplete="current-password"
        />
      </label>

      <p v-if="error" role="alert" class="font-body text-xs text-red-700">{{ error }}</p>

      <button
        type="submit"
        :disabled="loading"
        class="mt-2 py-2.5 px-3 rounded-lg bg-(--colour-accents) text-(--accent-text-colour) font-body text-xs hover:cursor-pointer disabled:opacity-60"
      >
        {{ loading ? 'Please wait...' : 'Sign in' }}
      </button>
    </form>

    <div
      class="mt-6 pt-5 border-t border-(--colour-header-border) font-body text-xs text-center text-(--colour-text-muted)"
    >
      New here?
      <button
        type="button"
        class="text-(--colour-accents) underline hover:cursor-pointer"
        @click="$emit('switch-to-sign-up')"
      >
        Sign up
      </button>
    </div>
  </div>
</template>
