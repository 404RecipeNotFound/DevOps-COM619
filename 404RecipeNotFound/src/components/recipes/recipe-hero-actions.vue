<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, type RouteLocationRaw } from 'vue-router'

//the icons in the corner of a recipe's hero image: what state it's in, then what you can do with it
const props = defineProps<{
  isDraft: boolean
  isPublic: boolean
  //false hides the comments icon, e.g. on a draft
  hasComments?: boolean
  commentsOpen?: boolean
  //only passed for the owner, the edit icon is hidden without it
  editRoute?: RouteLocationRaw
  //a mailto link for reporting the recipe, only passed to people who don't own it
  reportHref?: string
}>()

defineEmits<{
  (e: 'toggle-comments'): void
}>()

const visibility = computed(() => (props.isPublic ? 'Public' : 'Private'))

const iconClass = 'flex items-center justify-center size-9 md:size-10 rounded-full shadow-md'
//see-through for the ones that only tell you something, solid for the ones you can click
const statusClass = 'bg-gray-900/60 text-gray-50'
const buttonClass =
  'transition hover:scale-110 hover:cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-50'
const offClass = 'bg-(--colour-header) text-(--colour-accents)'
//swapped round while the comments are open
const onClass = 'bg-(--colour-accents) text-(--accent-text-colour)'
</script>

<template>
  <div class="flex flex-row items-center gap-x-2">
    <!-- status icons: the title is the hover tooltip, the sr-only text is what screen readers read out -->
    <span v-if="isDraft" title="Draft" :class="[iconClass, statusClass]">
      <i-lucide-file-clock class="size-5" aria-hidden="true" />
      <span class="sr-only">Draft</span>
    </span>
    <span :title="visibility" :class="[iconClass, statusClass]">
      <i-lucide-globe v-if="isPublic" class="size-5" aria-hidden="true" />
      <i-lucide-lock v-else class="size-5" aria-hidden="true" />
      <span class="sr-only">{{ visibility }}</span>
    </span>
    <button
      v-if="hasComments"
      type="button"
      aria-label="Comments"
      aria-controls="comments"
      :aria-expanded="commentsOpen"
      :title="commentsOpen ? 'Hide comments' : 'Show comments'"
      :class="[iconClass, buttonClass, commentsOpen ? onClass : offClass]"
      @click="$emit('toggle-comments')"
    >
      <i-lucide-message-circle class="size-5" aria-hidden="true" />
    </button>
    <RouterLink
      v-if="editRoute"
      :to="editRoute"
      aria-label="Edit recipe"
      title="Edit recipe"
      :class="[iconClass, buttonClass, offClass]"
    >
      <i-lucide-pencil class="size-5" aria-hidden="true" />
    </RouterLink>
    <a
      v-if="reportHref"
      :href="reportHref"
      aria-label="Report recipe"
      title="Report recipe"
      :class="[iconClass, buttonClass, offClass]"
    >
      <i-lucide-flag class="size-5" aria-hidden="true" />
    </a>
  </div>
</template>
