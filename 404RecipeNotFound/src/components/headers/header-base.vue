<script setup lang="ts">
import { ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import logoWithName from '@/components/icons/app-logo-with-name.vue'
import hamburger from '@/components/buttons/hamburger-button.vue'
import NavButton from '@/components/buttons/nav-button.vue'
import ActionButton from '@/components/buttons/action-button.vue'
import UserProfileBadge from '@/components/user/user-profile-badge.vue'
import HamburgerAvatarBadge from '@/components/user/user-profile-hamburger-badge.vue'
import { isLoggedIn, currentUser, executeLogout } from '@/auth'

const router = useRouter()
const route = useRoute()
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
const handleLogout = () => executeLogout(router, route)
</script>

<template>
  <header class="sticky top-0 flex flex-row border-b px-2.5 py-4 shadow-xs custom-header z-50">
    <nav class="flex flex-row items-center w-full h-full justify-between">
      <logoWithName class="text-(--colour-accents)" />

      <!-- Desktop Links & Auth -->
      <div class="hidden md:flex md:items-center md:gap-4">
        <!-- Page-specific links go here -->
        <slot />

        <!-- Desktop Badge & Sign out -->
        <template v-if="isLoggedIn">
          <div class="flex items-center gap-3">
            <UserProfileBadge :name="currentUser?.name || 'User'" />
            <ActionButton label="Sign out" :action="handleLogout" />
          </div>
        </template>
        <template v-else>
          <NavButton label="Sign in" route-name="guest.auth" />
        </template>

        <NavButton
          v-if="automaticallyShowHome && $route.name != homeRoute"
          label="Back to Home"
          routeName="guest.home"
        />
      </div>

      <!-- Hamburger Button -->
      <hamburger :is-menu-open="isMenuOpen" @toggle="toggleMenu" />
    </nav>
  </header>

  <!-- Mobile Full-Screen Menu -->
  <div
    v-if="isMenuOpen"
    class="md:hidden flex flex-col fixed top-(--header-height,73px) left-0 w-screen h-[calc(100vh-73px)] custom-background z-40 py-6 px-4 gap-y-4 shadow-lg overflow-y-auto"
  >
    <!-- Hamburger Avatar Badge (Picture on top, name/email underneath) -->
    <template v-if="isLoggedIn">
      <HamburgerAvatarBadge :name="currentUser?.name || 'User'" :email="currentUser?.email" />
      <ActionButton label="Sign out" :action="handleLogout" />
    </template>
    <template v-else>
      <NavButton label="Sign in" route-name="guest.auth" />
    </template>

    <div class="flex flex-col gap-y-1 pt-2 border-t border-(--colour-header-border)">
      <!-- Page-specific mobile links go here -->
      <slot />
      <NavButton
        v-if="automaticallyShowHome && $route.name != homeRoute"
        label="Back to Home"
        routeName="guest.home"
      />
    </div>
  </div>
</template>
