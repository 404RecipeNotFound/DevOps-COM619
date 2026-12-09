import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useAuthStore } from '@/stores/auth'
import { fetchCurrentUser, getToken, setToken } from '@/auth'
import { useFakeBackend } from '@/testing/use-fake-backend'
import type { FakeBackend } from '@/testing/fake-backend'

describe('useAuthStore', () => {
  let backend: FakeBackend

  beforeEach(() => {
    setActivePinia(createPinia())
    backend = useFakeBackend()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('starts signed out', () => {
    const authStore = useAuthStore()
    expect(authStore.isLoggedIn).toBe(false)
    expect(authStore.user).toBeNull()
  })

  it('login keeps the token and loads who it belongs to', async () => {
    const account = backend.addAccount('chef', { firstName: 'Chef', surname: 'John' })
    const authStore = useAuthStore()

    await authStore.login({ email: 'chef@example.com', password: 'Password1' })

    expect(authStore.isLoggedIn).toBe(true)
    expect(authStore.user).toMatchObject({
      id: account.uuid,
      email: 'chef@example.com',
      name: 'Chef John',
    })
    expect(getToken()).toBe(backend.tokenFor(account))
  })

  it('login rejects the wrong password', async () => {
    backend.addAccount('chef')
    const authStore = useAuthStore()

    await expect(
      authStore.login({ email: 'chef@example.com', password: 'Wrong1234' }),
    ).rejects.toThrow('Email address or password is incorrect.')
    expect(authStore.isLoggedIn).toBe(false)
  })

  it('login does not send a leftover token', async () => {
    backend.addAccount('chef')
    setToken('no-longer-valid', 3_600_000)

    await useAuthStore().login({ email: 'chef@example.com', password: 'Password1' })

    expect(backend.requests[0]?.headers).not.toHaveProperty('authorization')
  })

  it('register creates the account and signs straight in', async () => {
    const authStore = useAuthStore()
    await authStore.register({
      firstName: 'New',
      surname: 'Chef',
      email: 'new@example.com',
      password: 'Password123',
    })

    expect(authStore.user).toMatchObject({ name: 'New Chef', email: 'new@example.com' })
  })

  describe('updateProfile', () => {
    const picture = new File(['picture'], 'me.png', { type: 'image/png' })
    const saves = () => backend.requests.filter((r) => r.method === 'PUT').map((r) => r.path)

    const signedInStore = async () => {
      backend.addAccount('chef', { firstName: 'Chef', surname: 'John' })
      const authStore = useAuthStore()
      await authStore.login({ email: 'chef@example.com', password: 'Password1' })
      return authStore
    }

    it('saves a new name and picture, and shows them', async () => {
      const authStore = await signedInStore()

      await authStore.updateProfile({ firstName: 'Head', surname: 'Chef', avatar: picture })

      expect(authStore.user?.name).toBe('Head Chef')
      expect(authStore.user?.avatarUrl).toContain(btoa('picture'))
      expect(saves()).toEqual(['/account', '/account/profile-picture'])
    })

    it('only sends what changed', async () => {
      const authStore = await signedInStore()

      await authStore.updateProfile({ firstName: 'Chef', surname: 'John', avatar: picture })
      expect(saves()).toEqual(['/account/profile-picture'])
    })

    it('says when only the name was saved', async () => {
      const authStore = await signedInStore()
      vi.stubGlobal('fetch', async (path: string, init: RequestInit) =>
        path.endsWith('picture') ? new Response(null, { status: 413 }) : backend.fetch(path, init),
      )

      await expect(
        authStore.updateProfile({ firstName: 'Head', surname: 'Chef', avatar: picture }),
      ).rejects.toThrow('Your name was saved, but not your picture. That picture is too large.')
      expect(authStore.user?.name).toBe('Head Chef')
    })

    it('says so while the backend does not have the endpoint', async () => {
      const authStore = await signedInStore()
      vi.stubGlobal('fetch', async () => new Response(null, { status: 404 }))

      await expect(authStore.updateProfile({ firstName: 'Head', surname: 'Chef' })).rejects.toThrow(
        'Your profile cannot be saved yet, please try again later.',
      )
    })
  })

  it('logout clears the session and the token', async () => {
    backend.addAccount('chef')
    const authStore = useAuthStore()
    await authStore.login({ email: 'chef@example.com', password: 'Password1' })

    authStore.logout()
    expect(authStore.isLoggedIn).toBe(false)
    expect(getToken()).toBeNull()
    expect(localStorage.length).toBe(0)
  })

  it('signs out on the page once the token has expired', async () => {
    backend.addAccount('chef')
    const authStore = useAuthStore()
    await authStore.login({ email: 'chef@example.com', password: 'Password1' })

    vi.useFakeTimers({ now: Date.now() + 3_600_001 })
    getToken()

    expect(authStore.isLoggedIn).toBe(false)
  })

  it('knows no token means nobody is signed in, without asking the backend', async () => {
    await expect(fetchCurrentUser()).resolves.toBeNull()
    expect(backend.requests).toHaveLength(0)
  })
})
