<script setup lang="ts">
import { RouterLink } from 'vue-router'
import layout from '@/components/layouts/main-layout.vue'
import headingText from '@/components/text/heading-text.vue'

//the Online Safety Act assessments, each one its own policy page served by GET /api/v1/policies/{name}
const assessments = [
  {
    route: 'guest.illegal-content-risk-assessment',
    title: 'Illegal Content Risk Assessment',
    summary: 'The risk of illegal content appearing on this site, and what we do about it.',
  },
  {
    route: 'guest.childrens-access-assessment',
    title: "Children's Access Assessment",
    summary: 'Whether children are likely to use this site.',
  },
  {
    route: 'guest.childrens-risk-assessment',
    title: "Children's Risk Assessment",
    summary:
      'The risk of children seeing content that is harmful to them, and how we protect them.',
  },
] as const
</script>

<template>
  <layout>
    <template #content>
      <section class="flex flex-col py-6 px-3 md:px-12 w-full max-w-4xl mx-auto">
        <div class="flex flex-col mb-6">
          <heading-text
            heading-text="Online Safety"
            class="text-4xl text-(--colour-accents) mb-2"
          />
        </div>

        <div
          class="flex flex-col gap-y-6 rounded-xl border border-(--colour-header-border) bg-(--colour-header) p-5 md:p-8 font-body text-sm text-(--colour-text) leading-relaxed"
        >
          <p>
            The Online Safety Act 2023 requires us to assess the risks of harmful and illegal
            content on this site and to keep a record. Our assessments are below. To report content
            or make a complaint, see the
            <RouterLink
              :to="{ name: 'guest.terms-of-use' }"
              class="underline text-(--colour-accents)"
            >
              Terms of Use</RouterLink
            >.
          </p>

          <ul class="flex flex-col gap-y-4">
            <li v-for="assessment in assessments" :key="assessment.route" class="flex flex-col">
              <RouterLink
                :to="{ name: assessment.route }"
                class="font-semibold underline underline-offset-2 text-(--colour-accents)"
              >
                {{ assessment.title }}
              </RouterLink>
              <span class="text-(--colour-text-muted)">{{ assessment.summary }}</span>
            </li>
          </ul>
        </div>
      </section>
    </template>
  </layout>
</template>
