<script setup lang="ts">
import logoWithName from '@/components/icons/app-logo-with-name.vue'

defineProps({
  year: {
    type: Number,
    default: () => new Date().getFullYear(),
  },
})
</script>

<template>
  <footer
    class="w-full border-t border-(--colour-header-border) bg-(--colour-header) text-(--colour-text) px-4 py-3 mt-auto text-xs font-body"
  >
    <div class="max-w-6xl mx-auto flex flex-col gap-1.5">
      <!-- Top Row: Brand, Links & Copyright -->
      <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <div class="flex flex-wrap items-center gap-x-3 gap-y-1">
          <logoWithName class="text-(--colour-accents) scale-90 origin-left" />
          <span class="opacity-75">
            Non-commercial university student project (not officially endorsed).
          </span>
        </div>

        <nav aria-label="Legal and policies" class="flex items-center gap-4">
          <a
            href="#privacy-policy-stub"
            class="underline underline-offset-2 hover:text-(--colour-accents) transition-colors"
          >
            Privacy Policy
          </a>
          <a
            href="#terms-of-use-stub"
            class="underline underline-offset-2 hover:text-(--colour-accents) transition-colors"
          >
            Terms of Use
          </a>
          <span class="opacity-65">&copy; {{ year }}</span>
        </nav>
      </div>

      <!-- Disclaimer directly below -->
      <p class="text-[11px] opacity-70 leading-snug">
        <strong>Disclaimer:</strong> Recipes are user-submitted and unverified; users are responsible
        for checking allergens and safe food preparation.
      </p>
    </div>
  </footer>
</template>