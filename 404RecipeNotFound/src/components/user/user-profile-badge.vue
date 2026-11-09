<script setup lang="ts">
import UserProfileAvatar from '@/components/user/user-profile-avatar.vue'

defineProps({
  name: {
    type: String,
    required: true,
  },
  layout: {
    type: String,
    default: 'horizontal', // 'horizontal' for Desktop nav, 'vertical' or 'mobile' for Menu drawer
  },
})
</script>

<template>
  <!-- Horizontal layout (Desktop Header) -->
  <div
    v-if="layout === 'horizontal'"
    class="flex items-center gap-2.5 px-2 py-1 rounded-full transition-colors hover:bg-(--colour-background)"
  >
    <UserProfileAvatar :name="name" size="sm" />
    <span class="font-body text-xs font-semibold text-(--colour-text) truncate max-w-[140px]">
      {{ name }}
    </span>
  </div>

  <!-- Mobile Stacked/Drawer layout -->
  <div
    v-else
    class="flex items-center gap-3 p-3 rounded-xl bg-(--colour-header) border border-(--colour-header-border) shadow-xs"
  >
    <UserProfileAvatar :name="name" size="md" />
    <div class="flex flex-col min-w-0">
      <span class="font-body text-sm font-semibold text-(--colour-text) truncate">
        {{ name }}
      </span>
      <span class="font-meta text-[10px] text-(--colour-text-muted)"> Logged In </span>
    </div>
  </div>
</template>
