import { ref } from 'vue'
import { useRoute } from 'vue-router'
import routerInstance from '@/router'
import { startGithubLogin } from '@/auth'

export const useGithubSignIn = () => {
  const vueRoute = useRoute()

  const error = ref('')
  const loading = ref(false)

  const start = () => {
    error.value = ''
    loading.value = true
    try {
      const route = vueRoute ?? routerInstance.currentRoute.value
      //remember where they were going so the callback page can send them there afterwards
      startGithubLogin(route?.query?.redirect)
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Something went wrong, please try again.'
      loading.value = false
    }
  }

  return { error, loading, start }
}
