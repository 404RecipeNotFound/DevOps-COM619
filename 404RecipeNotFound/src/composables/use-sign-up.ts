import { ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import routerInstance from '@/router'
import { validateRegister, executeRegister } from '@/auth'

export const useSignUp = () => {
  const vueRouter = useRouter()
  const vueRoute = useRoute()

  const username = ref('')
  const email = ref('')
  const password = ref('')
  const confirmPassword = ref('')
  //the Privacy Policy and Terms of Use checkbox: starts unticked, and sign up is blocked until it's ticked
  const agreedToPolicies = ref(false)
  const error = ref('')
  const loading = ref(false)

  const submit = async () => {
    error.value = validateRegister(
      {
        username: username.value.trim(),
        email: email.value.trim(),
        password: password.value,
      },
      confirmPassword.value,
    )
    if (!error.value && !agreedToPolicies.value) {
      error.value = 'Please agree to the Privacy Policy and Terms of Use.'
    }
    if (error.value) return

    loading.value = true
    try {
      await executeRegister({
        username: username.value.trim(),
        email: email.value.trim(),
        password: password.value,
      })

      const router = vueRouter ?? routerInstance
      const route = vueRoute ?? routerInstance.currentRoute.value
      const redirect = typeof route?.query?.redirect === 'string' ? route.query.redirect : null

      if (redirect?.startsWith('/')) {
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
    email,
    password,
    confirmPassword,
    agreedToPolicies,
    error,
    loading,
    submit,
  }
}
