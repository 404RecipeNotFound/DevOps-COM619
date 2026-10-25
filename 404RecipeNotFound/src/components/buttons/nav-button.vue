<script setup lang="ts">
import { useRouter } from 'vue-router'

const router = useRouter()

const props = defineProps({
  label: {
    type: String,
    required: true,
  },
  routeName: {
    type: String,
    required: true,
  },
})

const nextPage = () => {
  if (props.routeName) {
    router.push({ name: props.routeName })
  }
}
</script>

<template>
  <button
    @click="nextPage"
    class="py-1 px-3 rounded-lg bg-(--colour-accents) text-(--accent-text-colour)"
  >
    {{ label }}
  </button>
</template>
