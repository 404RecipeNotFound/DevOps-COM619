import { ref, computed } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { getMyRecipes, type Recipe } from '@/services/recipe-service'

//the signed in user's own recipes for the My recipes page, drafts included
export const useMyRecipes = () => {
  const auth = useAuthStore()

  const recipes = ref<Recipe[]>([])
  const loading = ref(false)
  const error = ref('')

  //drafts first so unfinished recipes are easy to get back to, then alphabetical
  const sorted = computed(() =>
    [...recipes.value].sort(
      (a, b) => Number(b.isDraft) - Number(a.isDraft) || a.title.localeCompare(b.title),
    ),
  )

  const load = async () => {
    const userUuid = auth.user?.id
    if (!userUuid) return

    loading.value = true
    error.value = ''
    try {
      recipes.value = await getMyRecipes(userUuid)
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Something went wrong, please try again.'
    } finally {
      loading.value = false
    }
  }

  //not awaited on purpose, load catches its own errors and puts them in error
  void load()

  return { recipes: sorted, loading, error, load }
}
