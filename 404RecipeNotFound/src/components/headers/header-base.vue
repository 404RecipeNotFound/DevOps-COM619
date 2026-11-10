<script setup lang="ts">
import { ref } from 'vue'
import logoWithName from '@/components/icons/app-logo-with-name.vue'
import hamburger from '@/components/buttons/hamburger-button.vue'
import NavButton from '@/components/buttons/nav-button.vue'

const isMenuOpen = ref(false)
const toggleMenu = () => {
  isMenuOpen.value = !isMenuOpen.value
}

defineProps({
  automaticallyShowHome: {
    type: Boolean,
    default: true,
  },
})

const homeRoute = 'guest.home'
</script>

<template>
  <header class="sticky top-0 flex flex-row border-b px-2.5 py-4 shadow-xs custom-header z-50">
    <nav class="flex flex-row items-center w-full h-full justify-between">
      <logoWithName class="text-(--colour-accents)" />

      <!-- Desktop Links -->
      <div class="hidden md:flex md:items-center md:gap-4">
        <slot />
        <NavButton
          v-if="automaticallyShowHome && $route.name != homeRoute"
          label="Back to Home"
          routeName="guest.home"
        />
      </div>

      <!-- Hamburger Button, with room beside it for anything that should always show on mobile -->
      <div class="flex flex-row items-center gap-x-2 md:hidden">
        <slot name="mobile" />
        <hamburger :is-menu-open="isMenuOpen" @toggle="toggleMenu" />
      </div>
    </nav>
  </header>

  <!-- Mobile Full-Screen Menu, does not obscure the header -->
  <div
    v-if="isMenuOpen"
    class="md:hidden flex flex-col fixed top-(--header-height,73px) left-0 w-screen h-[calc(100vh-73px)] custom-background z-40 py-6 px-2 gap-y-1 shadow-lg overflow-y-auto"
  >
    <slot />
    <NavButton
      v-if="automaticallyShowHome && $route.name != homeRoute"
      label="Back to Home"
      routeName="guest.home"
    />
  </div>
</template>
