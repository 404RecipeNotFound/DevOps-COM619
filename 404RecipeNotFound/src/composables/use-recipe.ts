import { ref, computed, watch, toValue, type MaybeRefOrGetter } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { getRecipe, type Recipe } from '@/services/recipe-service'

//loads a recipe and works out whether the signed in user is allowed to edit it
export const useRecipe = (
  ownerId: MaybeRefOrGetter<string>,
  recipeId: MaybeRefOrGetter<string>,
) => {
  const auth = useAuthStore()

  const recipe = ref<Recipe | null>(null)
  const loading = ref(false)
  const error = ref('')

  //this only decides what the page shows - the backend still has to check ownership when saving
  const isOwner = computed(
    () => !!recipe.value && !!auth.user && recipe.value.ownerId === auth.user.id,
  )

  //bumped on every load so a slow response for an old recipe can't overwrite a newer one
  let latestRequest = 0

  const load = async () => {
    const request = ++latestRequest
    loading.value = true
    error.value = ''
    try {
      const loaded = await getRecipe(auth.token, toValue(ownerId), toValue(recipeId))
      if (request === latestRequest) recipe.value = loaded
    } catch (e) {
      if (request !== latestRequest) return
      recipe.value = null
      error.value = e instanceof Error ? e.message : 'Something went wrong, please try again.'
    } finally {
      if (request === latestRequest) loading.value = false
    }
  }

  watch(() => [toValue(ownerId), toValue(recipeId)], load, { immediate: true })

  return { recipe, loading, error, isOwner, load }
}
