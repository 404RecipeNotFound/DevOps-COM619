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
    expect(authStore.token).toBeNull()
    expect(authStore.user).toBeNull()
  })

  it('restores session from localStorage on initialization', () => {
    localStorage.setItem('auth.token', 'stored-token')
    localStorage.setItem(
      'auth.user',
      JSON.stringify({ id: '123', email: 'stored@example.com', name: 'Saved User' }),
    )

    const authStore = useAuthStore()
    expect(authStore.isLoggedIn).toBe(true)
    expect(authStore.token).toBe('stored-token')
    expect(authStore.user?.email).toBe('stored@example.com')
  })

  it('login updates store state and saves to localStorage', async () => {
    const authStore = useAuthStore()
    await authStore.login({ email: 'chef@example.com', password: 'Password123' })

    expect(authStore.isLoggedIn).toBe(true)
    expect(authStore.token).toBe('mock-token')
    expect(authStore.user?.email).toBe('chef@example.com')
    expect(localStorage.getItem('auth.token')).toBe('mock-token')
  })

  it('register updates store state and saves to localStorage', async () => {
    const authStore = useAuthStore()
    await authStore.register({
      name: 'New Chef',
      email: 'new@example.com',
      password: 'Password123',
    })

    expect(authStore.isLoggedIn).toBe(true)
    expect(authStore.token).toBe('mock-token')
    expect(authStore.user?.name).toBe('New Chef')
    expect(authStore.user?.email).toBe('new@example.com')
  })

  it('logout clears state and removes keys from localStorage', async () => {
    const authStore = useAuthStore()
    await authStore.login({ email: 'chef@example.com', password: 'Password123' })
    expect(authStore.isLoggedIn).toBe(true)

    authStore.logout()

    expect(authStore.isLoggedIn).toBe(false)
    expect(authStore.token).toBeNull()
    expect(authStore.user).toBeNull()
    expect(localStorage.getItem('auth.token')).toBeNull()
    expect(localStorage.getItem('auth.user')).toBeNull()
  })
})
