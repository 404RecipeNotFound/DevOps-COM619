import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import router from '@/router'
import { useSignUp } from '@/composables/use-sign-up'
import { isLoggedIn, currentUser } from '@/auth'
import { useFakeBackend } from '@/testing/use-fake-backend'
import type { FakeBackend } from '@/testing/fake-backend'

describe('useSignUp composable', () => {
  let backend: FakeBackend

  beforeEach(async () => {
    setActivePinia(createPinia())
    backend = useFakeBackend()
    await router.push('/')
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  const filledIn = () => {
    const form = useSignUp()
    form.firstName.value = 'Gordon'
    form.surname.value = 'Smith'
    form.email.value = 'gordon@example.com'
    form.password.value = 'ValidPass123'
    form.confirmPassword.value = 'ValidPass123'
    return form
  }

  it('validates name, email, password strength and matching passwords', async () => {
    const { firstName, surname, email, password, confirmPassword, error, submit } = useSignUp()

    await submit()
    expect(error.value).toBe('Please enter your first name.')

    firstName.value = 'Gordon'
    await submit()
    expect(error.value).toBe('Please enter your surname.')

    surname.value = 'Smith'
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

  it('registers and automatically logs the user in', async () => {
    const { error, submit } = filledIn()

    await submit()

    expect(error.value).toBe('')
    expect(isLoggedIn.value).toBe(true)
    expect(currentUser.value?.name).toBe('Gordon Smith')
    expect(currentUser.value?.email).toBe('gordon@example.com')
    expect(router.currentRoute.value.name).toBe('guest.home')
  })

  it('reports an email that is already taken', async () => {
    backend.addAccount('gordon')
    const { error, submit } = filledIn()

    await submit()

    expect(error.value).toBe(
      'We could not create your account. That email address may already be in use.',
    )
    expect(isLoggedIn.value).toBe(false)
  })
})
