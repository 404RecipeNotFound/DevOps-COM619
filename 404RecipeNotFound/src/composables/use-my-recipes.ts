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
    const token = auth.token
    const user = auth.user
    if (!token || !user) return

    loading.value = true
    error.value = ''
    try {
      recipes.value = await getMyRecipes(token, user.id)
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Something went wrong, please try again.'
    } finally {
      loading.value = false
    }
  }

  load()

  return { recipes: sorted, loading, error, load }
}
