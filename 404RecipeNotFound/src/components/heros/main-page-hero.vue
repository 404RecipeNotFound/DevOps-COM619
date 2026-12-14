<script setup lang="ts">
import logo from '@/components/icons/app-logo.vue'
import customHero from '@/components/heros/custom-hero.vue'
import HeadingText from '../text/heading-text.vue'
</script>

<template>
  <customHero>
    <logo class="size-16" />
    <heading-text
      :heading-text="$t('app.name')"
      class="text-4xl md:text-5xl tracking-tight drop-shadow-md"
    />
  </customHero>
</template>
