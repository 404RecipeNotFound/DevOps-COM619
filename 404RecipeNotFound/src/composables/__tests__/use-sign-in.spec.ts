import { describe, it, expect, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import router from '@/router'
import { useSignIn } from '@/composables/use-sign-in'
import { clearSession, isLoggedIn, currentUser } from '@/auth'

describe('useSignIn composable', () => {
  beforeEach(async () => {
    setActivePinia(createPinia())
    clearSession()
    await router.push('/')
  })

  it('validates email format and password presence', async () => {
    const { email, password, error, submit } = useSignIn()

    email.value = 'invalid-email'
    password.value = 'secret'
    await submit()
    expect(error.value).toBe('Please enter a valid email address.')

    email.value = 'user@example.com'
    password.value = ''
    await submit()
    expect(error.value).toBe('Please enter your password.')
  })

  it('successfully logs in and redirects to home', async () => {
    const { email, password, error, submit } = useSignIn()

    email.value = 'user@example.com'
    password.value = 'password123'
    await submit()

    expect(error.value).toBe('')
    expect(isLoggedIn.value).toBe(true)
    expect(currentUser.value?.email).toBe('user@example.com')
    expect(router.currentRoute.value.name).toBe('guest.home')
  })
})
