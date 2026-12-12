import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import router from '@/router'
import { useSignIn } from '@/composables/use-sign-in'
import { clearSession, isLoggedIn, currentUser } from '@/auth'
import { tokenStore } from '@/api'
import { useFakeBackend } from '@/testing/use-fake-backend'

describe('useSignIn composable', () => {
  beforeEach(async () => {
    setActivePinia(createPinia())
    clearSession()
    useFakeBackend().addAccount({
      username: 'chef',
      email: 'chef@example.com',
      firstName: 'Chef',
      surname: 'John',
    })
    await router.push('/')
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('needs a valid email address and a password', async () => {
    const { email, password, error, submit } = useSignIn()

    await submit()
    expect(error.value).toBe('Please enter your email address.')

    email.value = 'chef'
    await submit()
    expect(error.value).toBe('Please enter a valid email address.')

    email.value = 'chef@example.com'
    await submit()
    expect(error.value).toBe('Please enter your password.')
    expect(password.value).toBe('')
  })

  it('shows the error for the wrong password and keeps no token', async () => {
    const { email, password, error, submit } = useSignIn()

    email.value = 'chef@example.com'
    password.value = 'NotRight1'
    await submit()

    expect(error.value).toBe('Email or password is incorrect.')
    expect(isLoggedIn.value).toBe(false)
    expect(tokenStore.get()).toBeNull()
  })

  it('logs in with the email, keeps the JWT and redirects to home', async () => {
    const { email, password, error, submit } = useSignIn()

    email.value = ' chef@example.com '
    password.value = 'Password1'
    await submit()

    expect(error.value).toBe('')
    expect(isLoggedIn.value).toBe(true)
    expect(tokenStore.get()).toBe('fake-jwt.chef')
    expect(currentUser.value).toMatchObject({ email: 'chef@example.com', name: 'Chef John' })
    expect(router.currentRoute.value.name).toBe('guest.home')
  })
})
