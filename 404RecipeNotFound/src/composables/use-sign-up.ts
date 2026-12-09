import { ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import routerInstance from '@/router'
import { validateRegister, executeRegister } from '@/auth'

export const useSignUp = () => {
  const vueRouter = useRouter()
  const vueRoute = useRoute()

  const firstName = ref('')
  const surname = ref('')
  const email = ref('')
  const password = ref('')
  const confirmPassword = ref('')
  const error = ref('')
  const loading = ref(false)

  const submit = async () => {
    error.value = validateRegister(
      {
        firstName: firstName.value.trim(),
        surname: surname.value.trim(),
        email: email.value.trim(),
        password: password.value,
      },
      confirmPassword.value,
    )
    if (error.value) return

    loading.value = true
    try {
      await executeRegister({
        firstName: firstName.value.trim(),
        surname: surname.value.trim(),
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
    firstName,
    surname,
    email,
    password,
    confirmPassword,
    error,
    loading,
    submit,
  }
}
