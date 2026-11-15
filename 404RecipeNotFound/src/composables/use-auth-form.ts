import { ref, computed } from 'vue'
import { useSignIn } from './use-sign-in'
import { useSignUp } from './use-sign-up'

export type AuthMode = 'signIn' | 'signUp'

// Backwards-compatible wrapper that delegates to the separate useSignIn and useSignUp composables
export const useAuthForm = () => {
  const mode = ref<AuthMode>('signIn')
  const signIn = useSignIn()
  const signUp = useSignUp()

  const isSignUp = computed(() => mode.value === 'signUp')

  const switchMode = (newMode: AuthMode) => {
    mode.value = newMode
    signIn.email.value = ''
    signIn.password.value = ''
    signIn.error.value = ''
    signUp.name.value = ''
    signUp.email.value = ''
    signUp.password.value = ''
    signUp.confirmPassword.value = ''
    signUp.error.value = ''
  }

  const name = computed({
    get: () => signUp.name.value,
    set: (val) => {
      signUp.name.value = val
    },
  })

  const email = computed({
    get: () => (isSignUp.value ? signUp.email.value : signIn.email.value),
    set: (val) => {
      signIn.email.value = val
      signUp.email.value = val
    },
  })

  const password = computed({
    get: () => (isSignUp.value ? signUp.password.value : signIn.password.value),
    set: (val) => {
      signIn.password.value = val
      signUp.password.value = val
    },
  })

  const confirmPassword = computed({
    get: () => signUp.confirmPassword.value,
    set: (val) => {
      signUp.confirmPassword.value = val
    },
  })

  const error = computed({
    get: () => (isSignUp.value ? signUp.error.value : signIn.error.value),
    set: (val) => {
      if (isSignUp.value) signUp.error.value = val
      else signIn.error.value = val
    },
  })

  const loading = computed(() => (isSignUp.value ? signUp.loading.value : signIn.loading.value))

  const submit = async () => {
    if (isSignUp.value) {
      await signUp.submit()
    } else {
      await signIn.submit()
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
