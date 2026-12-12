import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useAuthStore } from '@/stores/auth'
import { clearSession, fetchCurrentUser } from '@/auth'
import { useFakeBackend } from '@/testing/use-fake-backend'
import type { FakeBackend } from '@/testing/fake-backend'

describe('useAuthStore', () => {
  let backend: FakeBackend

  beforeEach(() => {
    setActivePinia(createPinia())
    clearSession()
    localStorage.clear()
    backend = useFakeBackend()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('starts signed out', () => {
    const authStore = useAuthStore()
    expect(authStore.isLoggedIn).toBe(false)
    expect(authStore.user).toBeNull()
  })

  it('login signs in with the JWT and keeps nothing in localStorage', async () => {
    backend.addAccount({ username: 'chef', firstName: 'Chef', surname: 'John' })
    const authStore = useAuthStore()

    await authStore.login({ email: 'chef@example.com', password: 'Password1' })

    expect(authStore.isLoggedIn).toBe(true)
    expect(authStore.user).toMatchObject({
      username: 'chef@example.com',
      email: 'chef@example.com',
      name: 'Chef John',
    })
    expect(localStorage).toHaveLength(0)
  })

  it('login rejects the wrong password', async () => {
    backend.addAccount({ username: 'chef' })
    const authStore = useAuthStore()

    await expect(
      authStore.login({ email: 'chef@example.com', password: 'Wrong1234' }),
    ).rejects.toThrow('Email or password is incorrect.')
    expect(authStore.isLoggedIn).toBe(false)
  })

  it('register creates the account and signs straight in', async () => {
    const authStore = useAuthStore()
    await authStore.register({
      email: 'new@example.com',
      password: 'Password123',
      agreedToPolicies: true,
    })

    expect(authStore.user).toMatchObject({
      username: 'new@example.com',
      email: 'new@example.com',
    })
    expect(authStore.user?.id).toMatch(/^[0-9a-f-]{36}$/)
  })

  it('register is refused without agreeing to the policies', async () => {
    const authStore = useAuthStore()

    await expect(
      authStore.register({
        email: 'new@example.com',
        password: 'Password123',
        agreedToPolicies: false,
      }),
    ).rejects.toThrow('You must agree to the privacy policy to sign up')
  })

  it('updateProfilePicture uploads the picture and refreshes the user', async () => {
    backend.addAccount({ username: 'chef' })
    const authStore = useAuthStore()
    await authStore.login({ email: 'chef@example.com', password: 'Password1' })
    expect(authStore.user?.avatarUrl).toBeUndefined()

    await authStore.updateProfilePicture(new File(['x'], 'me.png', { type: 'image/png' }))

    expect(authStore.user?.avatarUrl).toMatch(/^data:image\//)
  })

  it('logout clears the session', async () => {
    backend.addAccount({ username: 'chef' })
    const authStore = useAuthStore()
    await authStore.login({ email: 'chef@example.com', password: 'Password1' })

    authStore.logout()
    expect(authStore.isLoggedIn).toBe(false)
  })

  it('knows a missing token means nobody is signed in', async () => {
    await expect(fetchCurrentUser()).resolves.toBeNull()
  })
})
