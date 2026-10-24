<script setup lang="ts">
import layout from '@/components/layouts/auth-layout.vue'
import authForm from '@/components/forms/auth-form.vue'
import headingText from '@/components/text/heading-text.vue'
//TODO: swap for the scones image from Figma once it's exported into assets/images
import authImage from '@/assets/images/cake-hero.jpg'
</script>

<template>
  <layout>
    <template #content>
      <div class="flex flex-1 w-full items-center justify-center px-6 py-8">
        <div
          class="grid w-full max-w-4xl overflow-hidden rounded-2xl border border-(--colour-header-border) custom-header md:grid-cols-2"
        >
          <!-- image panel, hidden on small screens -->
          <div class="relative hidden md:block min-h-128">
            <img
              :src="authImage"
              alt="Freshly baked food on a table"
              class="absolute inset-0 w-full h-full object-cover object-center"
            />
            <div
              class="absolute inset-0 bg-linear-to-t from-gray-900/80 via-gray-900/20 to-transparent pointer-events-none"
            ></div>
            <div class="absolute inset-x-0 bottom-0 p-8 text-gray-50">
              <div class="w-6 h-0.5 mb-4 bg-(--colour-background)/60"></div>
              <heading-text
                :heading-text="'Good food.\nEven better company.'"
                :heading-number="2"
                class="text-4xl leading-tight mb-4 whitespace-pre-line"
              />
              <p class="font-body text-xs max-w-64">
                A little inspiration, a few favourite recipes, and a place at the table. Make
                yourself at home.
              </p>
            </div>
          </div>

          <div class="flex items-center justify-center px-6 py-12">
            <auth-form />
          </div>
        </div>
      </div>
    </template>
  </layout>
</template>
