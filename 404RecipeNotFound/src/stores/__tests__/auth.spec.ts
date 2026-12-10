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

  it('login signs in with the cookie and keeps nothing in localStorage', async () => {
    backend.addAccount({ username: 'chef', profile: { firstName: 'Chef', surname: 'John' } })
    const authStore = useAuthStore()

    await authStore.login({ username: 'chef', password: 'Password1' })

    expect(authStore.isLoggedIn).toBe(true)
    expect(authStore.user).toMatchObject({
      username: 'chef',
      email: 'chef@example.com',
      name: 'Chef John',
    })
    expect(localStorage).toHaveLength(0)
  })

  it('login rejects the wrong password', async () => {
    backend.addAccount({ username: 'chef' })
    const authStore = useAuthStore()

    await expect(authStore.login({ username: 'chef', password: 'Wrong1234' })).rejects.toThrow(
      'Username or password is incorrect.',
    )
    expect(authStore.isLoggedIn).toBe(false)
  })

  it('register creates the account and signs straight in, without a profile yet', async () => {
    const authStore = useAuthStore()
    await authStore.register({
      username: 'newchef',
      email: 'new@example.com',
      password: 'Password123',
    })

    expect(authStore.user).toMatchObject({
      username: 'newchef',
      email: 'new@example.com',
      profileId: null,
    })
  })

  it('register reports a taken username', async () => {
    backend.addAccount({ username: 'chef' })
    const authStore = useAuthStore()

    await expect(
      authStore.register({ username: 'chef', email: 'other@example.com', password: 'Password123' }),
    ).rejects.toThrow('That username or email is already in use.')
  })

  it('updateProfile creates the profile the first time, then updates it', async () => {
    backend.addAccount({ username: 'chef' })
    const authStore = useAuthStore()
    await authStore.login({ username: 'chef', password: 'Password1' })

    await authStore.updateProfile({ firstName: 'Chef', surname: 'John' })
    expect(authStore.user?.profileId).not.toBeNull()
    expect(authStore.user?.name).toBe('Chef John')

    await authStore.updateProfile({ firstName: 'Head', surname: 'Chef' })
    expect(authStore.user?.name).toBe('Head Chef')
    expect(backend.profiles).toHaveLength(1)
  })

  it('logout clears the session', async () => {
    backend.addAccount({ username: 'chef' })
    const authStore = useAuthStore()
    await authStore.login({ username: 'chef', password: 'Password1' })

    authStore.logout()
    expect(authStore.isLoggedIn).toBe(false)
  })

  it('knows a missing cookie means nobody is signed in', async () => {
    await expect(fetchCurrentUser()).resolves.toBeNull()
  })
})
