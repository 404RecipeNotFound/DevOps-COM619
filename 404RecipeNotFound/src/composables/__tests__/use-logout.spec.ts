import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import router from '@/router'
import { useLogout } from '@/composables/use-logout'
import { setSession, clearSession, isLoggedIn } from '@/auth'
import { addSignedInChef, testUser, useFakeBackend } from '@/testing/use-fake-backend'
import type { FakeBackend } from '@/testing/fake-backend'
import { tokenStore } from '@/api'

describe('useLogout composable', () => {
  let backend: FakeBackend

  beforeEach(async () => {
    setActivePinia(createPinia())
    clearSession()
    backend = useFakeBackend()
    addSignedInChef(backend)
    setSession(testUser())
    await router.push('/')
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('forgets the JWT and clears the session', async () => {
    expect(isLoggedIn.value).toBe(true)

    const { logout } = useLogout()
    await logout()

    expect(isLoggedIn.value).toBe(false)
    expect(tokenStore.get()).toBeNull()
  })

  it('still signs out on the page if the backend cannot be reached', async () => {
    vi.stubGlobal('fetch', () => Promise.reject(new TypeError('Failed to fetch')))

    await useLogout().logout()

    expect(isLoggedIn.value).toBe(false)
  })

  it('redirects to guest.home if logged out from a protected route', async () => {
    router.addRoute({
      path: '/protected-logout-test',
      name: 'auth.recipe.view',
      component: { template: '<div>Protected</div>' },
      meta: { requiresAuth: true },
    })

    await router.push('/protected-logout-test')
    expect(router.currentRoute.value.name).toBe('auth.recipe.view')

    const { logout } = useLogout()
    await logout()

    expect(router.currentRoute.value.name).toBe('guest.home')
  })
})
