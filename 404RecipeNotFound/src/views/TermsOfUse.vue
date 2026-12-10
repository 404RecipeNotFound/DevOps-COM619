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
            heading-text="Terms of Use"
            class="text-4xl text-(--colour-accents) mb-2"
          />
          <p class="font-body text-xs text-(--colour-text-muted)">
            Last updated: [Date]
          </p>
        </div>

        <!-- Terms Content Container -->
        <div
          class="flex flex-col gap-y-6 rounded-xl border border-(--colour-header-border) bg-(--colour-header) p-5 md:p-8 font-body text-sm text-(--colour-text) leading-relaxed"
        >
          <section class="flex flex-col gap-y-2">
            <h2 class="text-base font-semibold text-(--colour-accents)">
              1. About This Service &amp; Student Project Status
            </h2>
            <p class="text-(--colour-text-muted)">
              [Placeholder: State that this platform is a non-commercial university student project,
              not officially endorsed by the university, and subject to change or removal.]
            </p>
          </section>

          <section class="flex flex-col gap-y-2 pt-4 border-t border-(--colour-header-border)">
            <h2 class="text-base font-semibold text-(--colour-accents)">
              2. Acceptable Use &amp; Prohibited Content
            </h2>
            <p class="text-(--colour-text-muted)">
              [Placeholder: Prohibit illegal content, hate speech, harassment, and explicit or
              pornographic imagery, and note compliance obligations under the UK Online Safety Act
              2023 once reviewed by the team.]
            </p>
          </section>

          <section class="flex flex-col gap-y-2 pt-4 border-t border-(--colour-header-border)">
            <h2 class="text-base font-semibold text-(--colour-accents)">
              3. User Content, Copyright &amp; License
            </h2>
            <p class="text-(--colour-text-muted)">
              [Placeholder: Require users to confirm they own or have rights to the recipe text and
              photos they upload, and grant the site a non-exclusive license to host, display, and
              render them on the platform.]
            </p>
          </section>

          <section class="flex flex-col gap-y-2 pt-4 border-t border-(--colour-header-border)">
            <h2 class="text-base font-semibold text-(--colour-accents)">
              4. User-Submitted Recipes, Allergens &amp; Food Safety
            </h2>
            <p class="text-(--colour-text-muted)">
              [Placeholder: State that recipes are user-submitted and unverified, and that users
              are responsible for checking ingredients for allergens and following safe food
              preparation.]
            </p>
          </section>

          <section class="flex flex-col gap-y-2 pt-4 border-t border-(--colour-header-border)">
            <h2 class="text-base font-semibold text-(--colour-accents)">
              5. Account Suspension &amp; Content Removal
            </h2>
            <p class="text-(--colour-text-muted)">
              [Placeholder: Explain how content violating these terms may be removed, how accounts
              may be restricted, and how users can contact the project team.]
            </p>
          </section>
        </div>
      </section>
    </template>
  </layout>
</template>