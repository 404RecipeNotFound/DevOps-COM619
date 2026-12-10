import { ref, computed, watch, toValue, type MaybeRefOrGetter } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { getRecipe, blankRecipe, isUnsaved, type Recipe } from '@/services/recipe-service'

//loads a recipe and works out whether the signed in user is allowed to edit it.
//an empty recipeId means "New recipe": nothing is loaded or stored, the editor just starts from a blank recipe
//that only exists in the page until it's saved
export const useRecipe = (recipeId: MaybeRefOrGetter<string>) => {
  const auth = useAuthStore()

  const recipe = ref<Recipe | null>(null)
  const loading = ref(false)
  const error = ref('')

  //this only decides what the page shows - the backend still checks ownership when saving.
  //a new recipe belongs to whoever is writing it, even before they have a profile (saving will ask for one)
  const isOwner = computed(() => {
    if (!recipe.value || !auth.user) return false
    if (isUnsaved(recipe.value)) return true
    return auth.user.profileId != null && recipe.value.ownerId === String(auth.user.profileId)
  })

  //bumped on every load so a slow response for an old recipe can't overwrite a newer one
  let latestRequest = 0

  const load = async () => {
    const request = ++latestRequest
    error.value = ''

    if (!toValue(recipeId)) {
      recipe.value = auth.user ? blankRecipe(String(auth.user.profileId ?? '')) : null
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
    } finally {
      if (request === latestRequest) loading.value = false
    }
  }

  //a new recipe that has just been saved for the first time already holds what the server sent back,
  //so there's no need to fetch it again when the page moves to its real URL
  watch(
    () => toValue(recipeId),
    () => {
      if (recipe.value?.id && recipe.value.id === toValue(recipeId)) return
      //not awaited on purpose, load catches its own errors and puts them in error
      void load()
    },
    { immediate: true },
  )

  return { recipe, loading, error, isOwner, load }
}
