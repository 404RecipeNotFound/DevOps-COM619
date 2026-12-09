import { ref, computed, watch, toValue, type MaybeRefOrGetter } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { getRecipe, blankRecipe, SignInNeededError, type Recipe } from '@/services/recipe-service'
import router from '@/router'

//loads a recipe and works out whether the signed in user is allowed to edit it.
//an empty recipeId means "New recipe": nothing is loaded or stored, the editor just starts from a blank recipe
//that only exists in the page until it's saved
export const useRecipe = (recipeId: MaybeRefOrGetter<string>) => {
  const auth = useAuthStore()

  const recipe = ref<Recipe | null>(null)
  const loading = ref(false)
  const error = ref('')

  //this only decides what the page shows - the backend still checks ownership when saving
  const isOwner = computed(() => !!recipe.value && recipe.value.ownerId === auth.user?.id)

  //bumped on every load so a slow response for an old recipe can't overwrite a newer one
  let latestRequest = 0

  const load = async () => {
    const request = ++latestRequest
    error.value = ''

    if (!toValue(recipeId)) {
      recipe.value = auth.user ? blankRecipe(auth.user.id) : null
      loading.value = false
      return
    }

    loading.value = true
    try {
      const loaded = await getRecipe(toValue(recipeId))
      if (request === latestRequest) recipe.value = loaded
    } catch (e) {
      if (request !== latestRequest) return
      recipe.value = null
      error.value = e instanceof Error ? e.message : 'Something went wrong, please try again.'
      //they come back to the recipe once they've signed in
      if (e instanceof SignInNeededError) {
        const redirect = router.currentRoute.value.fullPath
        await router.replace({ name: 'guest.auth', query: { redirect } })
      }
    } finally {
      if (request === latestRequest) loading.value = false
    }
  }

  //a new recipe that has just been saved for the first time already holds what the server sent back,
  //so there's no need to fetch it again when the page moves to its real URL
  watch(
    () => toValue(recipeId),
    () => {
      if (recipe.value && recipe.value.id && recipe.value.id === toValue(recipeId)) return
      load()
    },
    { immediate: true },
  )

  return { recipe, loading, error, isOwner, load }
}
