import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import router from '@/router'
import { useSignIn } from '@/composables/use-sign-in'
import { isLoggedIn, currentUser } from '@/auth'
import { useFakeBackend } from '@/testing/use-fake-backend'

describe('useSignIn composable', () => {
  beforeEach(async () => {
    setActivePinia(createPinia())
    useFakeBackend().addAccount('chef')
    await router.push('/')
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('needs an email address and password', async () => {
    const { email, error, submit } = useSignIn()

    await submit()
    expect(error.value).toBe('Please enter your email address.')

    email.value = 'chef@example.com'
    await submit()
    expect(error.value).toBe('Please enter your password.')
  })

  it('shows the error for the wrong password', async () => {
    const { email, password, error, submit } = useSignIn()

    email.value = 'chef@example.com'
    password.value = 'NotRight1'
    await submit()

    expect(error.value).toBe('Email address or password is incorrect.')
    expect(isLoggedIn.value).toBe(false)
  })

  it('logs in and redirects to home', async () => {
    const { email, password, error, submit } = useSignIn()

    email.value = 'chef@example.com'
    password.value = 'Password1'
    await submit()

    expect(error.value).toBe('')
    expect(isLoggedIn.value).toBe(true)
    expect(currentUser.value?.email).toBe('chef@example.com')
    expect(router.currentRoute.value.name).toBe('guest.home')
  })
})
