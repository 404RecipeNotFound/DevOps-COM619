<script setup lang="ts">
import logo from '@/components/icons/app-logo.vue'
import headingText from '@/components/text/heading-text.vue'
import { useRouter } from 'vue-router'

const router = useRouter()

const routeTohome = () => {
  router.push({ name: 'guest.home' })
}
</script>

<template>
  <button
    class="flex flex-row items-center justify-center w-auto h-auto gap-x-1 py-3 px-2 hover:cursor-pointer"
    @click="routeTohome"
  >
    <logo class="size-8" />
    <headingText :heading-text="$t('app.name')" />
  </button>
</template>
