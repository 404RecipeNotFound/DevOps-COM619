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
})
</script>

<template>
  <div
    class="flex items-center gap-2.5 px-3 py-1 rounded-full transition-colors bg-(--colour-background)"
  >
    <UserProfileAvatar :name="name" :src="avatarUrl" size="sm" />
    <span class="font-body text-xs font-semibold text-(--colour-text) truncate max-w-35">
      {{ name }}
    </span>
  </div>
</template>
