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

  it('validates username and password presence', async () => {
    const { username, password, error, submit } = useSignIn()

    username.value = ''
    password.value = 'secret'
    await submit()
    expect(error.value).toBe('Please enter your username.')

    username.value = 'chef'
    password.value = ''
    await submit()
    expect(error.value).toBe('Please enter your password.')
  })

  it('successfully logs in and redirects to home', async () => {
    const { username, password, error, submit } = useSignIn()

    username.value = 'chef'
    password.value = 'password123'
    await submit()

    expect(error.value).toBe('')
    expect(isLoggedIn.value).toBe(true)
    expect(currentUser.value?.username).toBe('chef')
    expect(router.currentRoute.value.name).toBe('guest.home')
  })
})
