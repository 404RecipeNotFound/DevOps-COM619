import { describe, it, expect, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import router from '@/router'
import { useLogout } from '@/composables/use-logout'
import { setSession, clearSession, isLoggedIn, currentUser } from '@/auth'

describe('useLogout composable', () => {
  beforeEach(async () => {
    setActivePinia(createPinia())
    clearSession()
    await router.push('/')
  })

  it('clears auth store session on logout', async () => {
    setSession({ id: '1', email: 'test@example.com' })
    expect(isLoggedIn.value).toBe(true)

    const { logout } = useLogout()
    await logout()

    expect(isLoggedIn.value).toBe(false)
    expect(currentUser.value).toBeNull()
  })

  it('redirects to guest.home if logged out from a protected route', async () => {
    setSession({ id: '1', email: 'test@example.com' })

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
