<script setup lang="ts">
import logoWithName from '@/components/icons/app-logo-with-name.vue'
import navButton from '@/components/buttons/nav-button.vue'
import headerBase from '@/components/headers/header-base.vue'
</script>

<template>
  <headerBase>
    <logoWithName class="text-(--colour-accents)" />
    <div class="flex flex-row gap-x-2">
      <navButton label="Sign in" route-name="guest.auth" />
    </div>
  </headerBase>
</template>
