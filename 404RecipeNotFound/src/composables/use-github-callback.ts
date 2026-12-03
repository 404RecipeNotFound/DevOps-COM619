import { ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import routerInstance from '@/router'
import { completeGithubLogin } from '@/auth'

//runs on the page GitHub sends people back to, finishes signing them in
export const useGithubCallback = () => {
  const vueRouter = useRouter()
  const vueRoute = useRoute()

  const error = ref('')
  const loading = ref(false)

  const complete = async () => {
    const router = vueRouter ?? routerInstance
    const route = vueRoute ?? routerInstance.currentRoute.value
    const { code, state, error: githubError } = route.query

    error.value = ''

    //GitHub sends error=access_denied when they press cancel
    if (githubError) {
      error.value =
        githubError === 'access_denied'
          ? 'GitHub sign in was cancelled.'
          : 'GitHub could not sign you in, please try again.'
      return
    }

    if (typeof code !== 'string' || typeof state !== 'string') {
      error.value = 'This sign in link is not valid, please try again.'
      return
    }

    loading.value = true
    try {
      const { redirect } = await completeGithubLogin(code, state)
      //replace so the one time code is not left in the browser history
      await router.replace(redirect ?? { name: 'guest.home' })
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Something went wrong, please try again.'
    } finally {
      loading.value = false
    }
  }

  return { error, loading, complete }
}
