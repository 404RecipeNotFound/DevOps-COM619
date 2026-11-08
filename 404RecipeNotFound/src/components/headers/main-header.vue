<script setup lang="ts">
import { useRouter, useRoute } from 'vue-router'
import navButton from '@/components/buttons/nav-button.vue'
import actionButton from '@/components/buttons/action-button.vue'
import headerBase from '@/components/headers/header-base.vue'
import { isLoggedIn, currentUser, executeLogout } from '@/auth'

const router = useRouter()
const route = useRoute()

const handleLogout = () => executeLogout(router, route)
</script>

<template>
  <headerBase>
    <div class="flex flex-col md:flex-row items-stretch md:items-center gap-2">
      <template v-if="isLoggedIn">
        <span
          v-if="currentUser?.name || currentUser?.email"
          class="text-xs font-body text-(--colour-text-muted) px-2 text-center md:text-left self-center"
        >
          {{ currentUser?.name || currentUser?.email }}
        </span>
        <actionButton label="Sign out" :action="handleLogout" />
      </template>
      <template v-else>
        <navButton label="Sign in" route-name="guest.auth" />
      </template>
    </div>
  </headerBase>
</template>
