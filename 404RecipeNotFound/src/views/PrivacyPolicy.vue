<script setup lang="ts">
import layout from '@/components/layouts/main-layout.vue'
import headingText from '@/components/text/heading-text.vue'
</script>

<template>
  <layout>
    <template #content>
      <section class="flex flex-col py-6 px-3 md:px-12 w-full max-w-4xl mx-auto">
        <!-- Page Header -->
        <div class="flex flex-col mb-6">
          <heading-text
            heading-text="Privacy Policy"
            class="text-4xl text-(--colour-accents) mb-2"
          />
          <p class="font-body text-xs text-(--colour-text-muted)">
            Last updated: [Date]
          </p>
        </div>

        <!-- Policy Content Container -->
        <div
          class="flex flex-col gap-y-6 rounded-xl border border-(--colour-header-border) bg-(--colour-header) p-5 md:p-8 font-body text-sm text-(--colour-text) leading-relaxed"
        >
          <section class="flex flex-col gap-y-2">
            <h2 class="text-base font-semibold text-(--colour-accents)">
              1. About This Project
            </h2>
            <p class="text-(--colour-text-muted)">
              [Placeholder: Explain that this is a non-commercial university student project and not
              officially endorsed by the university.]
            </p>
          </section>

          <section class="flex flex-col gap-y-2 pt-4 border-t border-(--colour-header-border)">
            <h2 class="text-base font-semibold text-(--colour-accents)">
              2. Data We Collect
            </h2>
            <p class="text-(--colour-text-muted)">
              [Placeholder: List collected data — first name, surname, email address, hashed
              password, profile photo, and uploaded recipes.]
            </p>
          </section>

          <section class="flex flex-col gap-y-2 pt-4 border-t border-(--colour-header-border)">
            <h2 class="text-base font-semibold text-(--colour-accents)">
              3. Why We Collect It
            </h2>
            <p class="text-(--colour-text-muted)">
              [Placeholder: Explain how the data is used for account authentication, displaying
              profiles/recipes, and coursework demonstration.]
            </p>
          </section>

          <section class="flex flex-col gap-y-2 pt-4 border-t border-(--colour-header-border)">
            <h2 class="text-base font-semibold text-(--colour-accents)">
              4. Data Retention &amp; Your Rights
            </h2>
            <p class="text-(--colour-text-muted)">
              [Placeholder: Explain how long data is stored, how users can request deletion, and
              contact details.]
            </p>
          </section>
        </div>
      </section>
    </template>
  </layout>
</template>