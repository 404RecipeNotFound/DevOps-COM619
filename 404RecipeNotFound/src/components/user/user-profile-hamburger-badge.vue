<script setup lang="ts">
import UserProfileAvatar from '@/components/user/user-profile-avatar.vue'

defineProps({
  name: {
    type: String,
    required: true,
  },
  avatarUrl: {
    type: String,
    default: '',
  },
  email: {
    type: String,
    default: '',
  },
})
</script>

<template>
  <div
    class="flex flex-col items-center justify-center p-4 rounded-xl bg-(--colour-header) border border-(--colour-header-border) shadow-xs text-center gap-2"
  >
    <UserProfileAvatar :name="name" :src="avatarUrl" size="lg" />
    <div class="flex flex-col items-center min-w-0">
      <span class="font-body text-sm font-semibold text-(--colour-text) truncate max-w-full">
        {{ name }}
      </span>
      <span v-if="email" class="font-meta text-xs text-(--colour-text-muted) truncate max-w-full">
        {{ email }}
      </span>
    </div>
  </div>
</template>
