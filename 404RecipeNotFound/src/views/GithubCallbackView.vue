<script setup lang="ts">
import { onMounted } from 'vue'
import layout from '@/components/layouts/auth-layout.vue'
import headingText from '@/components/text/heading-text.vue'
import formError from '@/components/forms/alerts/form-error.vue'
import { useGithubCallback } from '@/composables/use-github-callback'

const { error, complete } = useGithubCallback()

onMounted(complete)
</script>

<template>
  <layout>
    <template #content>
      <div class="flex flex-1 w-full items-center justify-center px-6 py-8">
        <div
          class="flex flex-col w-full max-w-sm gap-y-4 rounded-2xl border border-(--colour-header-border) custom-header px-6 py-12 text-center"
        >
          <template v-if="error">
            <headingText
              heading-text="Sign in failed"
              class="text-3xl text-(--colour-accents)"
            />
            <formError :error="error" />
            <RouterLink
              :to="{ name: 'guest.auth' }"
              class="font-body text-xs text-(--colour-accents) underline"
            >
              Back to sign in
            </RouterLink>
          </template>

          <template v-else>
            <headingText
              heading-text="Signing you in"
              class="text-3xl text-(--colour-accents)"
            />
            <p class="font-body text-xs text-(--colour-text-muted)">
              Just a moment while we finish signing you in with GitHub.
            </p>
          </template>
        </div>
      </div>
    </template>
  </layout>
</template>
