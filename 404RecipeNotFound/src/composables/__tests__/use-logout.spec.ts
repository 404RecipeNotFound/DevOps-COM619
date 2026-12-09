import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import router from '@/router'
import { useLogout } from '@/composables/use-logout'
import { getToken, isLoggedIn } from '@/auth'
import { signInAs, useFakeBackend } from '@/testing/use-fake-backend'

describe('useLogout composable', () => {
  beforeEach(async () => {
    setActivePinia(createPinia())
    const backend = useFakeBackend()
    await signInAs(backend, backend.addAccount('chef'))
    await router.push('/')
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('forgets the token and clears the session', async () => {
    expect(isLoggedIn.value).toBe(true)

    const { logout } = useLogout()
    await logout()

    expect(isLoggedIn.value).toBe(false)
    expect(getToken()).toBeNull()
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
