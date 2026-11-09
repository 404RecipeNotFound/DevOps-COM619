<script setup lang="ts">
import { useRouter } from 'vue-router'
import navButton from '@/components/buttons/nav-button.vue'
import headerBase from '@/components/headers/header-base.vue'

const authorUuid = 'gdjhs'
const recipeUuid = 'adoidjsaoijdso'
import userAvatar from '@/components/icons/user-avatar.vue'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()

const logout = () => {
  auth.logout()
  router.push({ name: 'guest.home' })
}
</script>

<template>
  <headerBase>
    <div v-if="auth.isLoggedIn && auth.user" class="flex max-md:flex-col md:flex-row gap-2">
      <RouterLink
        :to="{ name: 'user.profile' }"
        class="flex flex-row items-center gap-x-2 rounded-full py-1 pl-1 pr-3 custom-background font-body text-xs text-(--colour-text) hover:underline"
      >
        <user-avatar
          :src="auth.user.avatarUrl"
          :name="auth.user.name || auth.user.email"
          alt=""
          class="size-7 text-xs"
        />
        {{ auth.user.name || auth.user.email }}
      </RouterLink>
      <button
        type="button"
        class="py-1.5 px-3 rounded-lg bg-(--colour-accents) text-(--accent-text-colour) font-body text-xs hover:cursor-pointer"
        @click="logout"
      >
        Log out
      </button>
    </div>
    <div v-else class="flex flex-row gap-x-2">
      <navButton label="Sign in" route-name="guest.auth" />
      <navButton
        label="Temp Recipe Link"
        route-name="auth.recipe.view"
        :params="{
          userUUID: authorUuid,
          recipeUUID: recipeUuid,
        }"
      />
    </div>

    <template v-if="auth.isLoggedIn && auth.user" #mobile>
      <RouterLink :to="{ name: 'user.profile' }" aria-label="Your profile">
        <user-avatar
          :src="auth.user.avatarUrl"
          :name="auth.user.name || auth.user.email"
          alt=""
          class="size-8 text-xs"
        />
      </RouterLink>
    </template>
  </headerBase>
</template>
