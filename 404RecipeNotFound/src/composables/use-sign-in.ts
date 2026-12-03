import { ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import routerInstance from '@/router'
import { validateLogin, executeLogin } from '@/auth'

export const useSignIn = () => {
  const vueRouter = useRouter()
  const vueRoute = useRoute()

  const username = ref('')
  const password = ref('')
  const error = ref('')
  const loading = ref(false)

  const submit = async () => {
    error.value = validateLogin({
      username: username.value.trim(),
      password: password.value,
    })
    if (error.value) return

    loading.value = true
    try {
      await executeLogin({
        username: username.value.trim(),
        password: password.value,
      })

      const router = vueRouter ?? routerInstance
      const route = vueRoute ?? routerInstance.currentRoute.value
      const redirect = typeof route?.query?.redirect === 'string' ? route.query.redirect : null

      if (redirect && redirect.startsWith('/')) {
        await router.push(redirect)
      } else {
        await router.push({ name: 'guest.home' })
      }
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Something went wrong, please try again.'
    } finally {
      loading.value = false
    }
  }

  return {
    username,
    password,
    error,
    loading,
    submit,
  }
}
