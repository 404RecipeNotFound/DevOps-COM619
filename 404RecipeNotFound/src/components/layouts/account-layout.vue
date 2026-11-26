<script setup lang="ts">
import mainHeader from '@/components/headers/main-header.vue'

defineProps({
  //short line shown under the sidebar links, describing the current page
  sidebarNote: {
    type: String,
    default: '',
  },
})

const linkClass =
  'flex flex-row items-center gap-x-3 rounded-lg border border-transparent px-3 py-2.5 font-body text-xs text-(--colour-text)'
//custom-header also sets the border colour, so the active link gets the outline from the design
const activeClass = 'custom-header shadow-xs'
//TODO: swap this for a RouterLink once the settings page exists
const comingSoonClass = 'opacity-60 cursor-not-allowed'
</script>

<template>
  <div class="flex flex-col w-full min-h-screen overflow-x-clip">
    <mainHeader />
    <div class="flex flex-row flex-1 custom-header">
      <!-- account sidebar, desktop only -->
      <aside
        class="hidden md:flex flex-col w-62 shrink-0 gap-y-1 border-r border-(--colour-header-border) bg-(--colour-sidebar) px-5 py-8"
      >
        <p class="font-body text-[0.65rem] uppercase tracking-wide text-(--colour-text) mb-2">
          Your account
        </p>
        <nav class="flex flex-col gap-y-1" aria-label="Account">
          <RouterLink
            :to="{ name: 'user.profile' }"
            :class="linkClass"
            :exact-active-class="activeClass"
          >
            <i-lucide-user class="size-4" />
            My profile
          </RouterLink>
          <RouterLink
            :to="{ name: 'user.recipes' }"
            :class="linkClass"
            :exact-active-class="activeClass"
          >
            <i-lucide-book-open class="size-4" />
            My recipes
          </RouterLink>
          <span :class="[linkClass, comingSoonClass]" aria-disabled="true" title="Coming soon">
            <i-lucide-settings class="size-4" />
            Settings
          </span>
        </nav>
        <p v-if="sidebarNote" class="font-body text-[0.65rem] text-(--colour-text-muted) mt-4">
          {{ sidebarNote }}
        </p>
      </aside>

      <main class="flex flex-col flex-1 min-w-0 px-4 py-6 md:px-8 md:py-8">
        <slot name="content" />
      </main>
    </div>
  </div>
</template>
