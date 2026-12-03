<script setup lang="ts">
import formError from '@/components/forms/alerts/form-error.vue'
import { useGithubSignIn } from '@/composables/use-github-sign-in'

const { error, loading, start } = useGithubSignIn()
</script>

<template>
  <div class="flex flex-col gap-y-4">
    <!-- divider between the email form and the GitHub button -->
    <div
      class="flex flex-row items-center gap-x-3 font-body text-xs text-(--colour-text-muted)"
      aria-hidden="true"
    >
      <span class="flex-1 h-px bg-(--colour-header-border)"></span>
      or
      <span class="flex-1 h-px bg-(--colour-header-border)"></span>
    </div>

    <button
      type="button"
      :disabled="loading"
      class="flex flex-row items-center justify-center gap-x-2 py-2.5 px-3 rounded-lg border border-(--colour-header-border) text-(--colour-text) font-body text-xs hover:cursor-pointer hover:text-(--colour-accents) disabled:opacity-60"
      @click="start"
    >
      <i-mdi-github class="size-4" aria-hidden="true" />
      {{ loading ? 'Redirecting to GitHub...' : 'Continue with GitHub' }}
    </button>

    <formError :error="error" />
  </div>
</template>
