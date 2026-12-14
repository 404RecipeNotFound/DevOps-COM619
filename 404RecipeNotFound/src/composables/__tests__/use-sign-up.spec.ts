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

  const fillValid = (form: ReturnType<typeof useSignUp>) => {
    form.email.value = 'gordon@example.com'
    form.password.value = 'ValidPass123'
    form.confirmPassword.value = 'ValidPass123'
  }

  it('validates email, password strength and matching passwords', async () => {
    const { email, password, confirmPassword, error, submit } = useSignUp()

    await submit()
    expect(error.value).toBe('Please enter a valid email address.')

    email.value = 'bad-email'
    await submit()
    expect(error.value).toBe('Please enter a valid email address.')

    email.value = 'gordon@example.com'
    await submit()
    expect(error.value).toBe('Please enter your password.')

    //no uppercase letter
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
    const form = useSignUp()
    fillValid(form)

    //starts unticked
    expect(form.agreedToPolicies.value).toBe(false)
    await form.submit()

    expect(form.error.value).toBe('Please agree to the Privacy Policy and Terms of Use.')
    expect(backend.accounts).toHaveLength(0)
    expect(isLoggedIn.value).toBe(false)

    form.agreedToPolicies.value = true
    await form.submit()
    expect(form.error.value).toBe('')
    expect(backend.accounts.map((a) => a.email)).toContain('gordon@example.com')
  })

  it('sends the email, password and both agreements, then signs straight in', async () => {
    const form = useSignUp()
    fillValid(form)
    form.agreedToPolicies.value = true

    await form.submit()

    const signup = backend.requests.find((r) => r.path === '/api/v1/auth/signup')
    expect(JSON.parse(signup!.body!)).toEqual({
      emailAddress: 'gordon@example.com',
      password: 'ValidPass123',
      agreedToPrivacyPolicy: true,
      agreedToTermsOfService: true,
    })
    expect(form.error.value).toBe('')
    expect(isLoggedIn.value).toBe(true)
    expect(currentUser.value).toMatchObject({ email: 'gordon@example.com' })
    expect(router.currentRoute.value.name).toBe('guest.home')
  })

  it('reports a failed sign up, e.g. an email that is already taken', async () => {
    backend.addAccount({ username: 'gordon', email: 'gordon@example.com' })
    const form = useSignUp()
    fillValid(form)
    form.agreedToPolicies.value = true

    await form.submit()

    expect(form.error.value).toBe(
      'Something went wrong, please try again. If you already have an account, try signing in.',
    )
    expect(isLoggedIn.value).toBe(false)
  })
})
