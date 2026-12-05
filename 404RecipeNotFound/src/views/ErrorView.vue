<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import layout from '@/components/layouts/main-layout.vue'
import headingText from '@/components/text/heading-text.vue'

//one page for every error the router can send someone to, the route decides which status it shows
//404 - the catch all at the bottom of the routes, for any URL that doesn't match a page
//403 - /forbidden, for pages that exist but the user isn't allowed to see
export type ErrorStatus = 404 | 403

const props = withDefaults(defineProps<{ status?: ErrorStatus }>(), { status: 404 })

const router = useRouter()

const errors: Record<ErrorStatus, { title: string; message: string }> = {
  404: {
    title: 'Recipe not found',
    message:
      "We looked everywhere in the kitchen but couldn't find the page you were after. It may have been moved, deleted, or never existed.",
  },
  403: {
    title: 'Forbidden',
    message:
      "This one's off the menu. You don't have permission to view this page - try signing in with a different account, or head back home.",
  },
}

const error = computed(() => errors[props.status])

//only offer "Go back" when there's a page in this app to go back to
const canGoBack = computed(() => !!router.options.history.state.back)
</script>

<template>
  <layout>
    <template #content>
      <section
        class="flex flex-col flex-1 items-center justify-center gap-y-4 px-4 py-16 text-center"
      >
        <i-lucide-cooking-pot
          v-if="status === 404"
          class="size-16 text-(--colour-accents)"
          aria-hidden="true"
        />
        <i-lucide-lock v-else class="size-16 text-(--colour-accents)" aria-hidden="true" />

        <p class="font-heading text-6xl md:text-7xl text-(--colour-accents)">Error {{ status }}</p>
        <heading-text
          :heading-text="error.title"
          class="text-3xl md:text-4xl text-(--colour-text)"
        />
        <p class="max-w-md font-body text-sm text-(--colour-text-muted)">
          {{ error.message }}
        </p>

        <div
          class="flex flex-col w-full max-w-xs gap-3 mt-2 md:flex-row md:justify-center md:max-w-none"
        >
          <button
            v-if="canGoBack"
            type="button"
            class="py-2.5 px-4 rounded-lg border border-(--colour-header-border) text-(--colour-accents) font-body text-xs hover:cursor-pointer"
            @click="router.back()"
          >
            Go back
          </button>
          <RouterLink
            :to="{ name: 'guest.home' }"
            class="flex flex-row items-center justify-center gap-x-1.5 py-2.5 px-4 rounded-lg bg-(--colour-accents) text-(--accent-text-colour) font-body text-xs hover:cursor-pointer"
          >
            <i-lucide-house class="size-4" aria-hidden="true" />
            Back to home
          </RouterLink>
        </div>
      </section>
    </template>
  </layout>
</template>
