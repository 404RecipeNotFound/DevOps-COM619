<script setup lang="ts">
import layout from '@/components/layouts/account-layout.vue'
import profileForm from '@/components/forms/profile/profile-form.vue'
import deleteAccountSection from '@/components/forms/profile/delete-account-section.vue'
</script>

<template>
  <layout sidebar-note="A familiar face and a little about the cook behind the recipes.">
    <template #content>
      <profile-form />
      <delete-account-section />
    </template>
  </layout>
</template>
