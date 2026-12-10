import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import router from '@/router'
import { useSignUp } from '@/composables/use-sign-up'
import { clearSession, isLoggedIn, currentUser } from '@/auth'
import { useFakeBackend } from '@/testing/use-fake-backend'
import type { FakeBackend } from '@/testing/fake-backend'

describe('useSignUp composable', () => {
  let backend: FakeBackend

  beforeEach(async () => {
    setActivePinia(createPinia())
    clearSession()
    backend = useFakeBackend()
    await router.push('/')
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('validates username, email, password strength and matching passwords', async () => {
    const { username, email, password, confirmPassword, error, submit } = useSignUp()

    await submit()
    expect(error.value).toBe('Please choose a username.')

    username.value = 'gordon'
    email.value = 'bad-email'
    await submit()
    expect(error.value).toBe('Please enter a valid email address.')

    email.value = 'gordon@example.com'
    await submit()
    expect(error.value).toBe('Please enter your password.')

    //no uppercase letter, which the backend needs
    password.value = 'validpass123'
    await submit()
    expect(error.value).toBe(
      'Password must be 8-25 characters, with an uppercase letter, a lowercase letter and a number.',
    )

    password.value = 'ValidPass123'
    confirmPassword.value = 'DifferentPass123'
    await submit()
    expect(error.value).toBe('Passwords do not match.')
    expect(backend.accounts).toHaveLength(0)
  })

  it('blocks sign up until the Privacy Policy and Terms of Use are agreed to', async () => {
    const { username, email, password, confirmPassword, agreedToPolicies, error, submit } =
      useSignUp()

    //starts unticked
    expect(agreedToPolicies.value).toBe(false)

    username.value = 'gordon'
    email.value = 'gordon@example.com'
    password.value = 'ValidPass123'
    confirmPassword.value = 'ValidPass123'
    await submit()

    expect(error.value).toBe('Please agree to the Privacy Policy and Terms of Use.')
    expect(backend.accounts).toHaveLength(0)
    expect(isLoggedIn.value).toBe(false)

    agreedToPolicies.value = true
    await submit()
    expect(error.value).toBe('')
    expect(backend.accounts.map((a) => a.username)).toContain('gordon')
  })

  it('registers and automatically logs the user in', async () => {
    const { username, email, password, confirmPassword, agreedToPolicies, error, submit } =
      useSignUp()

    username.value = 'gordon'
    email.value = 'gordon@example.com'
    password.value = 'ValidPass123'
    confirmPassword.value = 'ValidPass123'
    agreedToPolicies.value = true

    await submit()

    expect(error.value).toBe('')
    expect(isLoggedIn.value).toBe(true)
    expect(currentUser.value?.username).toBe('gordon')
    expect(currentUser.value?.email).toBe('gordon@example.com')
    expect(router.currentRoute.value.name).toBe('guest.home')
  })

  it('reports a username or email that is already taken', async () => {
    backend.addAccount({ username: 'gordon' })
    const { username, email, password, confirmPassword, agreedToPolicies, error, submit } =
      useSignUp()

    username.value = 'gordon'
    email.value = 'gordon2@example.com'
    password.value = 'ValidPass123'
    confirmPassword.value = 'ValidPass123'
    agreedToPolicies.value = true
    await submit()

    expect(error.value).toBe('That username or email is already in use.')
    expect(isLoggedIn.value).toBe(false)
  })
})
