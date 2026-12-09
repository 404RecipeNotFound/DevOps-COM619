<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import RecipeTile from '@/components/tiles/recipes/recipe-tile.vue'
import formError from '@/components/forms/alerts/form-error.vue'
import { useAuthStore } from '@/stores/auth'
import {
  getRecipeSummaries,
  setFavourited,
  setLiked,
  type RecipeSummary,
} from '@/services/recipe-service'

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()

const recipes = ref<RecipeSummary[]>([])
const loading = ref(true)
const error = ref('')

onMounted(async () => {
  try {
    recipes.value = await getRecipeSummaries(auth.isLoggedIn)
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Something went wrong, please try again.'
  } finally {
    loading.value = false
  }
})

//tiles only come with the author's id, so the only one it can name is the viewer
const creatorOf = (recipe: RecipeSummary) => (recipe.ownerId === auth.user?.id ? 'Your recipe' : '')

//likes and favourites need an account, so signed out users are sent to sign in first
const requireSignIn = async () => {
  if (auth.isLoggedIn) return
  await router.push({ name: 'guest.auth', query: { redirect: route.fullPath } })
  throw new Error('Sign in to like and favourite recipes.')
}

const saveLike = (recipe: RecipeSummary) => async (liked: boolean) => {
  await requireSignIn()
  await setLiked(recipe.id, liked)
}

const saveFavourite = (recipe: RecipeSummary) => async (favourited: boolean) => {
  await requireSignIn()
  await setFavourited(recipe.id, favourited)
}
</script>

<template>
  <p v-if="loading" role="status" class="font-body text-sm text-(--colour-text-muted)">
    Loading recipes...
  </p>
  <formError v-else-if="error" :error="error" />
  <p v-else-if="!recipes.length" class="font-body text-sm text-(--colour-text-muted)">
    No recipes have been shared yet.
  </p>
  <ul v-else class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
    <li v-for="recipe in recipes" :key="recipe.id" class="h-full">
      <RecipeTile
        :recipe-id="recipe.id"
        :title="recipe.title"
        :description="recipe.description"
        :creator="creatorOf(recipe)"
        :likes="recipe.likes"
        :liked="recipe.liked"
        :save-like="saveLike(recipe)"
        :favourites="recipe.favourites"
        :favourited="recipe.favourited"
        :save-favourite="saveFavourite(recipe)"
        :image-url="recipe.imageUrl"
        :comments="recipe.comments"
      />
    </li>
  </ul>
</template>
