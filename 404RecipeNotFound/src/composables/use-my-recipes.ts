import { ref, watch, toValue, type MaybeRefOrGetter } from 'vue'
import { getMyRecipes, type RecipeFilter, type RecipeListItem } from '@/services/recipe-service'

//the recipes for the My recipes page, loaded again whenever the filter changes
export const useMyRecipes = (filter: MaybeRefOrGetter<RecipeFilter> = 'all') => {
  const recipes = ref<RecipeListItem[]>([])
  const loading = ref(false)
  const error = ref('')

  //bumped on every load so a slow response for an old filter can't overwrite a newer one
  let latestRequest = 0

  const load = async () => {
    const request = ++latestRequest
    recipes.value = []
    loading.value = true
    error.value = ''
    try {
      const loaded = await getMyRecipes(toValue(filter))
      if (request === latestRequest) recipes.value = loaded
    } catch (e) {
      if (request !== latestRequest) return
      error.value = e instanceof Error ? e.message : 'Something went wrong, please try again.'
    } finally {
      if (request === latestRequest) loading.value = false
    }
  }

  watch(() => toValue(filter), load, { immediate: true })

  return { recipes, loading, error, load }
}
