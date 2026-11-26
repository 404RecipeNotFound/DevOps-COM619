import { describe, it, expect, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useAuthStore } from '@/stores/auth'

describe('useAuthStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
  })

  it('initializes with logged-out state when localStorage is empty', () => {
    const authStore = useAuthStore()
    expect(authStore.isLoggedIn).toBe(false)
    expect(authStore.user).toBeNull()
  })

  it('discards credentials persisted by the previous localStorage auth implementation', () => {
    localStorage.setItem('auth.token', 'stored-token')
    localStorage.setItem(
      'auth.user',
      JSON.stringify({ id: '123', email: 'stored@example.com', name: 'Saved User' }),
    )

    const authStore = useAuthStore()
    expect(authStore.isLoggedIn).toBe(false)
    expect(authStore.user).toBeNull()
    expect(localStorage.getItem('auth.token')).toBeNull()
    expect(localStorage.getItem('auth.user')).toBeNull()
  })

  it('login updates in-memory auth state without persisting a token', async () => {
    const authStore = useAuthStore()
    await authStore.login({ username: 'chef', password: 'Password123' })

    expect(authStore.isLoggedIn).toBe(true)
    expect(authStore.user?.username).toBe('chef')
    expect(localStorage.getItem('auth.token')).toBeNull()
  })

  it('register updates in-memory auth state without persisting a token', async () => {
    const authStore = useAuthStore()
    await authStore.register({
      username: 'new-chef',
      email: 'new@example.com',
      password: 'Password123',
    })

    expect(authStore.isLoggedIn).toBe(true)
    expect(authStore.user?.username).toBe('new-chef')
    expect(authStore.user?.email).toBe('new@example.com')
  })

  it('logout clears state and removes keys from localStorage', async () => {
    const authStore = useAuthStore()
    await authStore.login({ username: 'chef', password: 'Password123' })
    expect(authStore.isLoggedIn).toBe(true)

    await authStore.logout()

    expect(authStore.isLoggedIn).toBe(false)
    expect(authStore.user).toBeNull()
    expect(localStorage.getItem('auth.token')).toBeNull()
    expect(localStorage.getItem('auth.user')).toBeNull()
  })
})
