<script setup lang="ts">
import navButton from '@/components/buttons/nav-button.vue'
import headerBase from '@/components/headers/header-base.vue'
</script>

<template>
  <headerBase>
    <div class="flex flex-row gap-x-2">
      <navButton label="Sign in" route-name="guest.auth" />
    </div>
  </headerBase>
</template>
