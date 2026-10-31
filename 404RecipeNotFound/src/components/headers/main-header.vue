<script setup lang="ts">
import navButton from '@/components/buttons/nav-button.vue'
import headerBase from '@/components/headers/header-base.vue'

const authorUuid = 'gdjhs'
const recipeUuid = 'adoidjsaoijdso'
</script>

<template>
  <headerBase>
    <div class="flex flex-row gap-x-2">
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
  </headerBase>
</template>
