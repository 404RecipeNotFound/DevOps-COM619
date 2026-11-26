import { describe, it, expect, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import router from '@/router'
import { useSignUp } from '@/composables/use-sign-up'
import { clearSession, isLoggedIn, currentUser } from '@/auth'

describe('useSignUp composable', () => {
  beforeEach(async () => {
    setActivePinia(createPinia())
    clearSession()
    await router.push('/')
  })

  it('validates username, email, password strength and matching passwords', async () => {
    const { username, email, password, confirmPassword, error, submit } = useSignUp()

    // 1. Missing username
    await submit()
    expect(error.value).toBe('Please choose a username.')

    // 2. Invalid email
    username.value = 'chef-gordon'
    email.value = 'bad-email'
    await submit()
    expect(error.value).toBe('Please enter a valid email address.')

    // 3. Missing password
    email.value = 'gordon@example.com'
    await submit()
    expect(error.value).toBe('Please enter your password.')

    // 4. Weak password
    password.value = 'short'
    confirmPassword.value = 'short'
    await submit()
    expect(error.value).toBe(
      'Password must be 8–25 characters and include uppercase, lowercase, and a number.',
    )

    // 5. Mismatched passwords
    password.value = 'validPass123'
    confirmPassword.value = 'differentPass123'
    await submit()
    expect(error.value).toBe('Passwords do not match.')
  })

  it('registers and automatically logs the user in', async () => {
    const { username, email, password, confirmPassword, error, submit } = useSignUp()

    username.value = 'chef-gordon'
    email.value = 'gordon@example.com'
    password.value = 'ValidPass123'
    confirmPassword.value = 'ValidPass123'

    await submit()

    expect(error.value).toBe('')
    expect(isLoggedIn.value).toBe(true)
    expect(currentUser.value?.username).toBe('chef-gordon')
    expect(currentUser.value?.email).toBe('gordon@example.com')
    expect(router.currentRoute.value.name).toBe('guest.home')
  })
})
