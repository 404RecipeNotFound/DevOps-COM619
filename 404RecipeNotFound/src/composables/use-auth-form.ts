import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

export type AuthMode = 'signIn' | 'signUp'

//all the state and logic behind the sign in / sign up form, so the component only has to worry about the template
export const useAuthForm = () => {
  const router = useRouter()
  const auth = useAuthStore()

  const mode = ref<AuthMode>('signIn')
  const name = ref('')
  const email = ref('')
  const password = ref('')
  const confirmPassword = ref('')
  const error = ref('')
  const loading = ref(false)

  const isSignUp = computed(() => mode.value === 'signUp')

  const switchMode = (newMode: AuthMode) => {
    mode.value = newMode
    error.value = ''
    name.value = ''
    email.value = ''
    password.value = ''
    confirmPassword.value = ''
  }

  //returns an error message if the form is invalid, otherwise an empty string
  const validate = () => {
    if (isSignUp.value && !name.value.trim()) return 'Please enter your name.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value))
      return 'Please enter a valid email address.'
    if (!password.value) return 'Please enter your password.'
    if (isSignUp.value) {
      if (password.value.length < 8 || !/[a-z]/i.test(password.value) || !/\d/.test(password.value))
        return 'Password must be at least 8 characters, with a letter and a number.'
      if (password.value !== confirmPassword.value) return 'Passwords do not match.'
    }
    return ''
  }

  const submit = async () => {
    error.value = validate()
    if (error.value) return

    loading.value = true
    try {
      const credentials = { email: email.value.trim(), password: password.value }
      if (isSignUp.value) {
        await auth.register({ ...credentials, name: name.value.trim() })
      } else {
        await auth.login(credentials)
      }
      router.push({ name: 'guest.home' })
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Something went wrong, please try again.'
    } finally {
      loading.value = false
    }
  }

  return {
    mode,
    name,
    email,
    password,
    confirmPassword,
    error,
    loading,
    isSignUp,
    switchMode,
    submit,
  }
}
