<script setup lang="ts">
import { computed, type PropType } from 'vue'
import { RouterLink } from 'vue-router'
import HeadingText from '@/components/text/heading-text.vue'
import favouriteCount from '@/components/icons/interactions/favourite-count-icon.vue'
import commentCount from '@/components/icons/interactions/comment-count-icon.vue'
import likeCount from '@/components/icons/interactions/like-count-icon.vue'

const props = defineProps({
  recipeId: {
    type: String,
    required: true,
  },
  title: {
    type: String,
    required: true,
  },
  description: {
    type: String,
    required: true,
  },
  creator: {
    type: String,
    required: true,
  },
  likes: {
    type: Number,
    required: true,
  },
  favourites: {
    type: Number,
    required: true,
  },
  //left out when it isn't known: reading comments needs an account
  comments: {
    type: Number,
    default: undefined,
  },
  //the recipe's first photo. Without one the tile shows a plain block of colour instead
  imageUrl: {
    type: String,
    default: '',
  },
  //whether the signed in user already likes it
  liked: {
    type: Boolean,
    default: false,
  },
  //saves a like or unlike, leave it out and the heart only changes on the page
  saveLike: {
    type: Function as PropType<(liked: boolean) => Promise<void>>,
    default: undefined,
  },
  //whether the signed in user has it as a favourite
  favourited: {
    type: Boolean,
    default: false,
  },
  saveFavourite: {
    type: Function as PropType<(favourited: boolean) => Promise<void>>,
    default: undefined,
  },
})

//the title and the arrow icon take you to the recipe page, the comment count jumps straight to its comments
const recipeRoute = computed(() => ({ name: 'guest.recipe', params: { recipeId: props.recipeId } }))
</script>

<template>
  <article
    class="flex flex-col w-full h-full min-h-96 bg-(--tile-colour) rounded-2xl overflow-hidden shadow-sm"
  >
    <img
      v-if="imageUrl"
      :src="imageUrl"
      :alt="title"
      class="w-full h-48 object-center object-cover"
    />
    <div v-else class="w-full h-48 shrink-0 bg-(--colour-header-border)" aria-hidden="true" />
    <div class="flex flex-col w-full h-full px-4 py-3 sm:py-4 gap-y-3">
      <div class="flex flex-col h-12 text-(--text-recipe-heading)">
        <RouterLink :to="recipeRoute" class="w-fit hover:underline">
          <HeadingText :heading-text="title" :heading-number="3" class="text-xl" />
        </RouterLink>
        <span class="font-meta text-xs">{{ creator }}</span>
      </div>
      <p class="flex line-clamp-3 text-xs sm:text-sm font-body text-(--text-recipe-body) grow">
        {{ description }}
      </p>

      <div class="flex flex-row items-center gap-x-5 h-12">
        <likeCount class="h-5" :count="likes" :active="liked" :save="saveLike" />
        <favouriteCount
          class="h-6"
          :count="favourites"
          :active="favourited"
          :save="saveFavourite"
        />
        <RouterLink
          :to="{ ...recipeRoute, hash: '#comments' }"
          :aria-label="`Comments on ${title}`"
        >
          <commentCount class="h-5" :count="comments" />
        </RouterLink>
        <RouterLink
          :to="recipeRoute"
          :aria-label="`View the ${title} recipe`"
          title="View recipe"
          class="ml-auto flex items-center justify-center size-8 rounded-full text-(--colour-accents) hover:bg-divider"
        >
          <i-lucide-arrow-right class="size-5" />
        </RouterLink>
      </div>
    </div>
  </article>
</template>
