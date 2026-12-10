<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, type RouteLocationRaw } from 'vue-router'

//the icons in the corner of a recipe's hero image: what state it's in, then what you can do with it
const props = defineProps<{
  isDraft: boolean
  isPublic: boolean
  //left out when there's nothing to open, e.g. a draft has no comments and only the owner gets the editor
  commentsRoute?: RouteLocationRaw
  editRoute?: RouteLocationRaw
}>()

const visibility = computed(() => (props.isPublic ? 'Public' : 'Private'))

const iconClass = 'flex items-center justify-center size-9 md:size-10 rounded-full shadow-md'
//see-through for the ones that only tell you something, solid for the ones you can click
const statusClass = 'bg-gray-900/60 text-gray-50'
const buttonClass =
  'bg-(--colour-header) text-(--colour-accents) transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-50'
</script>

<template>
  <div class="flex flex-row items-center gap-x-2">
    <span
      v-if="isDraft"
      role="img"
      aria-label="Draft"
      title="Draft"
      :class="[iconClass, statusClass]"
    >
      <i-lucide-file-clock class="size-5" aria-hidden="true" />
    </span>
    <span role="img" :aria-label="visibility" :title="visibility" :class="[iconClass, statusClass]">
      <i-lucide-globe v-if="isPublic" class="size-5" aria-hidden="true" />
      <i-lucide-lock v-else class="size-5" aria-hidden="true" />
    </span>
    <!--replace, so the back button still leaves the recipe rather than just undoing the jump-->
    <RouterLink
      v-if="commentsRoute"
      :to="commentsRoute"
      replace
      aria-label="View comments"
      title="View comments"
      :class="[iconClass, buttonClass]"
    >
      <i-lucide-message-circle class="size-5" aria-hidden="true" />
    </RouterLink>
    <RouterLink
      v-if="editRoute"
      :to="editRoute"
      aria-label="Edit recipe"
      title="Edit recipe"
      :class="[iconClass, buttonClass]"
    >
      <i-lucide-pencil class="size-5" aria-hidden="true" />
    </RouterLink>
  </div>
</template>
