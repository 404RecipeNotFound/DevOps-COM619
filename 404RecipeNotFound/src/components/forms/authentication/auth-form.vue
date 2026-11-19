<script setup lang="ts">
import { ref } from 'vue'
import signInForm from '@/components/forms/authentication/sign-in-form.vue'
import signUpForm from '@/components/forms/authentication/sign-up-form.vue'

export type AuthMode = 'signIn' | 'signUp'

const mode = ref<AuthMode>('signIn')

const tabClass = (tab: AuthMode) =>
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
        @click="mode = 'signIn'"
      >
        Sign in
      </button>
      <button
        type="button"
        class="flex-1 py-1.5 rounded-md font-body text-xs hover:cursor-pointer"
        :class="tabClass('signUp')"
        @click="mode = 'signUp'"
      >
        Sign up
      </button>
    </div>

    <signInForm
      v-if="mode === 'signIn'"
      @switch-to-sign-up="mode = 'signUp'"
    />

    <signUpForm
      v-else
      @switch-to-sign-in="mode = 'signIn'"
    />
  </div>
</template>
