<script setup lang="ts">
import { ref } from 'vue'
import logoWithName from '@/components/icons/app-logo-with-name.vue'
import hamburger from '@/components/headers/support/header-hamburger-menu.vue'

const isMenuOpen = ref(false)
const toggleMenu = () => {
  isMenuOpen.value = !isMenuOpen.value
}
</script>

<template>
  <header class="relative flex flex-row border-b px-2.5 py-4 shadow-xs custom-header bg-white z-50">
    <nav class="flex flex-row items-center w-full h-full justify-between">
      <logoWithName class="text-(--colour-accents)" />

      <!-- Desktop Links -->
      <div class="hidden md:flex md:items-center md:gap-4">
        <slot />
      </div>

      <!-- Hamburger Button -->
      <hamburger :is-menu-open="isMenuOpen" @toggle="toggleMenu" />
    </nav>
  </header>

  <!-- Mobile Full-Screen Menu (Takes up screen *except* the header) -->
  <div
    v-if="isMenuOpen"
    class="md:hidden fixed top-[length:var(--header-height,73px)] left-0 w-screen h-[calc(100vh-73px)] bg-white z-40 p-6 flex flex-col gap-6 shadow-lg overflow-y-auto"
  >
    <slot />
  </div>
</template>
