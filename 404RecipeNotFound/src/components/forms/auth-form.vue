<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import headingText from '@/components/text/heading-text.vue'
import passwordInput from '@/components/forms/password-input.vue'

const router = useRouter()
const auth = useAuthStore()

type Mode = 'signIn' | 'signUp'

const mode = ref<Mode>('signIn')
const name = ref('')
const email = ref('')
const password = ref('')
const confirmPassword = ref('')
const error = ref('')
const loading = ref(false)

const isSignUp = computed(() => mode.value === 'signUp')

const switchMode = (newMode: Mode) => {
  mode.value = newMode
  error.value = ''
  confirmPassword.value = ''
}

//returns an error message if the form is invalid, otherwise an empty string
const validate = () => {
  if (isSignUp.value && !name.value.trim()) return 'Please enter your name.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value)) return 'Please enter a valid email address.'
  if (!password.value) return 'Please enter your password.'
  if (isSignUp.value) {
    if (password.value.length < 8 || !/[a-z]/i.test(password.value) || !/\d/.test(password.value))
      return 'Password must be at least 8 characters, with a letter and a number.'
    if (password.value !== confirmPassword.value) return 'Passwords do not match.'
  }
  return ''
}

const submit = async () => {
  error.value = validate()
  if (error.value) return

  loading.value = true
  try {
    const credentials = { email: email.value.trim(), password: password.value }
    if (isSignUp.value) {
      await auth.register({ ...credentials, name: name.value.trim() })
    } else {
      await auth.login(credentials)
    }
    router.push({ name: 'guest.home' })
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Something went wrong, please try again.'
  } finally {
    loading.value = false
  }
}

const tabClass = (tab: Mode) =>
  mode.value === tab
    ? 'custom-header text-(--colour-accents) shadow-xs'
    : 'text-(--colour-text) hover:text-(--colour-accents)'
</script>

<template>
  <div class="flex flex-col w-full max-w-sm">
    <!-- toggle between sign in and sign up -->
    <div class="flex flex-row gap-x-1 rounded-lg p-1 mb-6 custom-background">
      <button
        type="button"
        class="flex-1 py-1.5 rounded-md font-body text-xs hover:cursor-pointer"
        :class="tabClass('signIn')"
        @click="switchMode('signIn')"
      >
        Sign in
      </button>
      <button
        type="button"
        class="flex-1 py-1.5 rounded-md font-body text-xs hover:cursor-pointer"
        :class="tabClass('signUp')"
        @click="switchMode('signUp')"
      >
        Sign up
      </button>
    </div>

    <heading-text
      :heading-text="isSignUp ? 'Join the table' : 'Welcome back'"
      class="text-3xl text-(--colour-accents) mb-2"
    />
    <p class="font-body text-xs text-(--colour-text-muted) mb-6">
      {{
        isSignUp
          ? 'Create an account to save your favourites and share a little kitchen inspiration.'
          : 'Sign in to find your favourites and pick up where you left off.'
      }}
    </p>

    <form class="flex flex-col gap-y-4" novalidate @submit.prevent="submit">
      <label v-if="isSignUp" class="flex flex-col gap-y-1.5">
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
          :placeholder="isSignUp ? 'Create a password' : 'Enter your password'"
          :autocomplete="isSignUp ? 'new-password' : 'current-password'"
        />
        <span v-if="isSignUp" class="font-body text-[0.65rem] text-(--colour-text-muted)">
          Use at least 8 characters, with a letter and a number.
        </span>
      </label>

      <label v-if="isSignUp" class="flex flex-col gap-y-1.5">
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
        {{ loading ? 'Please wait...' : isSignUp ? 'Create account' : 'Sign in' }}
      </button>
    </form>

    <div
      class="mt-6 pt-5 border-t border-(--colour-header-border) font-body text-xs text-center text-(--colour-text-muted)"
    >
      {{ isSignUp ? 'Already have an account?' : 'New here?' }}
      <button
        type="button"
        class="text-(--colour-accents) underline hover:cursor-pointer"
        @click="switchMode(isSignUp ? 'signIn' : 'signUp')"
      >
        {{ isSignUp ? 'Sign in' : 'Sign up' }}
      </button>
    </div>
  </div>
</template>
