import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import router from '@/router'
import { useSignIn } from '@/composables/use-sign-in'
import { clearSession, isLoggedIn, currentUser } from '@/auth'
import { useFakeBackend } from '@/testing/use-fake-backend'

describe('useSignIn composable', () => {
  beforeEach(async () => {
    setActivePinia(createPinia())
    clearSession()
    useFakeBackend().addAccount({ username: 'chef', email: 'chef@example.com' })
    await router.push('/')
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('needs a username and password', async () => {
    const { username, password, error, submit } = useSignIn()

    await submit()
    expect(error.value).toBe('Please enter your username.')

    username.value = 'chef'
    await submit()
    expect(error.value).toBe('Please enter your password.')
  })

  it('shows the error for the wrong password', async () => {
    const { username, password, error, submit } = useSignIn()

    username.value = 'chef'
    password.value = 'NotRight1'
    await submit()

    expect(error.value).toBe('Username or password is incorrect.')
    expect(isLoggedIn.value).toBe(false)
  })

  it('logs in and redirects to home', async () => {
    const { username, password, error, submit } = useSignIn()

    username.value = 'chef'
    password.value = 'Password1'
    await submit()

    expect(error.value).toBe('')
    expect(isLoggedIn.value).toBe(true)
    expect(currentUser.value?.email).toBe('chef@example.com')
    expect(router.currentRoute.value.name).toBe('guest.home')
  })
})
