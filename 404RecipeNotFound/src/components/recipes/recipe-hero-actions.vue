<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { RouterLink, type RouteLocationRaw } from 'vue-router'
import { CONFIG } from '@/config/app'
import likeCount from '@/components/icons/interactions/like-count-icon.vue'
import favouriteCount from '@/components/icons/interactions/favourite-count-icon.vue'
import type { RecipeReactions } from '@/services/recipe-service'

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
  //false hides the like and favourite buttons, e.g. on a draft
  canReact?: boolean
  //the counts and the viewer's own reactions, null until they're known (and always for someone signed out)
  reactions?: RecipeReactions | null
  saveLike?: (liked: boolean) => Promise<void>
  saveFavourite?: (favourited: boolean) => Promise<void>
}>()

defineEmits<{
  (e: 'toggle-comments'): void
}>()

//the flag opens a note saying where to report the recipe, the same as the comment section's banner,
//so people without a mail app set up still see the address
const reportEmail = CONFIG.contactEmail
const reportOpen = ref(false)
const reportBox = ref<HTMLElement>()

//closes the note on a click anywhere else, or Escape
const closeOnOutsideClick = (event: MouseEvent) => {
  if (!reportBox.value?.contains(event.target as Node)) reportOpen.value = false
}
const closeOnEscape = (event: KeyboardEvent) => {
  if (event.key === 'Escape') reportOpen.value = false
}
const stopListening = () => {
  document.removeEventListener('click', closeOnOutsideClick)
  document.removeEventListener('keydown', closeOnEscape)
}
watch(reportOpen, (open) => {
  if (!open) return stopListening()
  document.addEventListener('click', closeOnOutsideClick)
  document.addEventListener('keydown', closeOnEscape)
})
onBeforeUnmount(stopListening)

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
    <!-- like and favourite, the same buttons as on a recipe tile. keyed so they pick up the counts once loaded -->
    <div
      v-if="canReact"
      :key="reactions ? 'loaded' : 'unknown'"
      class="flex flex-row items-center gap-x-3 h-9 md:h-10 px-3 rounded-full shadow-md font-body text-sm"
      :class="offClass"
    >
      <likeCount
        class="h-5"
        :count="reactions?.likes"
        :active="reactions?.liked"
        :save="saveLike"
      />
      <favouriteCount
        class="h-6"
        :count="reactions?.favourites"
        :active="reactions?.favourited"
        :save="saveFavourite"
      />
    </div>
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
    <div v-if="reportHref" ref="reportBox" class="relative">
      <button
        type="button"
        aria-label="Report recipe"
        aria-controls="report-recipe"
        :aria-expanded="reportOpen"
        title="Report recipe"
        :class="[iconClass, buttonClass, reportOpen ? onClass : offClass]"
        @click="reportOpen = !reportOpen"
      >
        <i-lucide-flag class="size-5" aria-hidden="true" />
      </button>
      <!-- <output> is announced like role="status". It only takes inline content, hence a span rather than a <p> -->
      <output
        v-if="reportOpen"
        id="report-recipe"
        class="block absolute right-0 top-full z-20 mt-2 w-64 rounded-md border border-(--colour-header-border) bg-(--colour-header) px-4 py-3 shadow-md"
      >
        <span class="block font-body text-xs text-(--colour-text)">
          See a recipe that breaks the rules? Report it to
          <a :href="reportHref" class="underline break-all">{{ reportEmail }}</a
          >.
        </span>
      </output>
    </div>
  </div>
</template>
