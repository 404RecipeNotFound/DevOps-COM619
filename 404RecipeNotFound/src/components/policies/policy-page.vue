<script setup lang="ts">
import layout from '@/components/layouts/main-layout.vue'
import headingText from '@/components/text/heading-text.vue'
import markdownContent from '@/components/text/markdown-content.vue'
import { usePolicy } from '@/composables/use-policy'
import type { PolicyName } from '@/api'

//one page for every policy document, the content comes from GET /api/v1/policies/{name}
const props = defineProps<{
  name: PolicyName
  //shown while loading, or if the document has no # heading of its own
  fallbackTitle: string
}>()

const { title, html, loading, error, reload } = usePolicy(props.name, props.fallbackTitle)
</script>

<template>
  <layout>
    <template #content>
      <section class="flex flex-col py-6 px-3 md:px-12 w-full max-w-4xl mx-auto">
        <div class="flex flex-col mb-6">
          <heading-text :heading-text="title" class="text-4xl text-(--colour-accents) mb-2" />
        </div>

        <div
          class="flex flex-col gap-y-6 rounded-xl border border-(--colour-header-border) bg-(--colour-header) p-5 md:p-8 font-body text-sm text-(--colour-text) leading-relaxed"
          :aria-busy="loading"
        >
          <p v-if="loading" class="text-(--colour-text-muted)">Loading…</p>

          <div v-else-if="error" role="alert" class="flex flex-col gap-y-3 items-start">
            <p class="text-(--colour-text-muted)">{{ error }}</p>
            <button
              type="button"
              class="underline text-(--colour-accents) hover:cursor-pointer"
              @click="reload"
            >
              Try again
            </button>
          </div>

          <markdown-content v-else :html="html" />
        </div>
      </section>
    </template>
  </layout>
</template>
