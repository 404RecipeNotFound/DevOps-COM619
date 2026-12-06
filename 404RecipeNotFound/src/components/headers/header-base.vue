<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import logoWithName from '@/components/icons/app-logo-with-name.vue'
import hamburger from '@/components/buttons/hamburger-button.vue'
import NavButton from '@/components/buttons/nav-button.vue'
import ActionButton from '@/components/buttons/action-button.vue'
import ThemeToggle from '@/components/buttons/theme-toggle-button.vue'
import UserProfileBadge from '@/components/user/user-profile-badge.vue'
import HamburgerAvatarBadge from '@/components/user/user-profile-hamburger-badge.vue'
import { isLoggedIn, currentUser, executeLogout } from '@/auth'

const router = useRouter()
const route = useRoute()
const isMenuOpen = ref(false)
const isDropdownOpen = ref(false)
const dropdownRef = ref<HTMLElement | null>(null)

const toggleMenu = () => {
  isMenuOpen.value = !isMenuOpen.value
}

const toggleDropdown = () => {
  isDropdownOpen.value = !isDropdownOpen.value
}

// Close dropdown when clicking outside
const handleClickOutside = (event: MouseEvent) => {
  if (dropdownRef.value && !dropdownRef.value.contains(event.target as Node)) {
    isDropdownOpen.value = false
  }
}

onMounted(() => document.addEventListener('click', handleClickOutside))
onUnmounted(() => document.removeEventListener('click', handleClickOutside))

defineProps({
  automaticallyShowHome: {
    type: Boolean,
    default: true,
  },
})

const homeRoute = 'guest.home'
const handleLogout = () => {
  isDropdownOpen.value = false
  executeLogout(router, route)
}
</script>

<template>
  <header class="sticky top-0 flex flex-row border-b px-2.5 py-4 shadow-xs custom-header z-50">
    <nav class="flex flex-row items-center w-full h-full justify-between">
      <logoWithName class="text-(--colour-accents)" />

      <!-- Desktop Links & Auth -->
      <div class="hidden md:flex md:items-center md:gap-4">
        <!-- Page-specific links go here -->
        <slot />

        <!-- Desktop Badge with Clickable Dropdown -->
        <template v-if="isLoggedIn">
          <div class="relative" ref="dropdownRef">
            <button
              type="button"
              @click="toggleDropdown"
              class="cursor-pointer focus:outline-hidden"
            >
              <UserProfileBadge
                :name="currentUser?.name || currentUser?.username || 'User'"
                :avatar-url="currentUser?.avatarUrl"
              />
            </button>

            <!-- Dropdown Menu -->
            <div
              v-if="isDropdownOpen"
              class="absolute right-0 mt-2 w-44 rounded-xl bg-(--colour-header) border border-(--colour-header-border) shadow-lg py-1.5 z-50 flex flex-col"
            >
              <RouterLink
                :to="{ name: 'user.profile' }"
                class="w-full text-left px-4 py-2 text-xs font-body text-(--colour-text) hover:bg-(--colour-background) transition-colors"
                @click="isDropdownOpen = false"
              >
                My profile
              </RouterLink>
              <RouterLink
                :to="{ name: 'user.recipes' }"
                class="w-full text-left px-4 py-2 text-xs font-body text-(--colour-text) hover:bg-(--colour-background) transition-colors"
                @click="isDropdownOpen = false"
              >
                My recipes
              </RouterLink>
              <RouterLink
                :to="{ name: 'user.stats' }"
                class="w-full text-left px-4 py-2 text-xs font-body text-(--colour-text) hover:bg-(--colour-background) transition-colors"
                @click="isDropdownOpen = false"
              >
                My stats
              </RouterLink>
              <button
                @click="handleLogout"
                class="w-full text-left px-4 py-2 text-xs font-body text-(--colour-text) hover:bg-(--colour-background) transition-colors cursor-pointer"
              >
                Sign out
              </button>
            </div>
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

        <ThemeToggle />
      </div>

      <!-- Hamburger Button, with room beside it for anything that should always show on mobile -->
      <div class="flex flex-row items-center gap-x-2 md:hidden">
        <slot name="mobile" />
        <hamburger :is-menu-open="isMenuOpen" @toggle="toggleMenu" />
      </div>
    </nav>
  </header>

  <!-- Mobile Full-Screen Menu -->
  <div
    v-if="isMenuOpen"
    class="md:hidden flex flex-col fixed top-(--header-height,73px) left-0 w-screen h-[calc(100vh-73px)] custom-background z-40 py-6 px-4 gap-y-4 shadow-lg overflow-y-auto"
  >
    <!-- Hamburger Avatar Badge (Picture on top, name/email underneath) -->
    <template v-if="isLoggedIn">
      <HamburgerAvatarBadge
        :name="currentUser?.name || currentUser?.username || 'User'"
        :email="currentUser?.email"
        :avatar-url="currentUser?.avatarUrl"
      />
      <NavButton label="My profile" route-name="user.profile" />
      <NavButton label="My recipes" route-name="user.recipes" />
      <NavButton label="My stats" route-name="user.stats" />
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

    <ThemeToggle />
  </div>
</template>
