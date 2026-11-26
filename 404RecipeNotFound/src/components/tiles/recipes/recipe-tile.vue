<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import foodImage from '@/assets/images/cake-hero.jpg'
import HeadingText from '@/components/text/heading-text.vue'
import favouriteCount from '@/components/icons/interactions/favourite-count-icon.vue'
import commentCount from '@/components/icons/interactions/comment-count-icon.vue'
import likeCount from '@/components/icons/interactions/like-count-icon.vue'

const props = defineProps({
  //id of the user who created the recipe, part of the recipe page URL
  ownerId: {
    type: String,
    required: true,
  },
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
  comments: {
    type: Number,
    required: true,
  },
})

//both the title and the arrow icon take you to the recipe page
const recipeRoute = computed(() => ({
  name: 'auth.recipe.view',
  params: { userUUID: props.ownerId, recipeUUID: props.recipeId },
}))
</script>

<template>
  <article
    class="flex flex-col w-full h-full min-h-96 bg-(--tile-colour) rounded-2xl overflow-hidden shadow-sm"
  >
    <img :src="foodImage" :alt="title" class="w-full h-48 object-center object-cover" />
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
        <likeCount class="h-5" :count="likes" />
        <favouriteCount class="h-6" :count="favourites" />
        <commentCount class="h-5" :count="comments" />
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
