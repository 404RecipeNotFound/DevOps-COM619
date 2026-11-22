import { describe, it, expect, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import router from '@/router'
import { setSession, clearSession } from '@/auth'

describe('Router navigation guard', () => {
  beforeEach(async () => {
    setActivePinia(createPinia())
    clearSession()
    await router.push('/')
  })

  it('allows unauthenticated users to visit public guest routes', async () => {
    await router.push('/')
    expect(router.currentRoute.value.name).toBe('guest.home')

    await router.push('/auth')
    expect(router.currentRoute.value.name).toBe('guest.auth')
  })

  it('redirects unauthenticated users from protected routes to /auth with redirect query', async () => {
    router.addRoute({
      path: '/protected-test',
      name: 'auth.test',
      component: { template: '<div>Protected</div>' },
      meta: { requiresAuth: true, title: 'Protected Page' },
    })

    await router.push('/protected-test')
    expect(router.currentRoute.value.name).toBe('guest.auth')
    expect(router.currentRoute.value.query.redirect).toBe('/protected-test')
  })

  it('allows authenticated users to access protected routes', async () => {
    setSession('valid-token', { id: '1', email: 'test@example.com' })

    router.addRoute({
      path: '/protected-test-2',
      name: 'auth.test2',
      component: { template: '<div>Protected</div>' },
      meta: { requiresAuth: true, title: 'Protected Page 2' },
    })

    await router.push('/protected-test-2')
    expect(router.currentRoute.value.name).toBe('auth.test2')
  })

  it('redirects authenticated users away from guest-only auth page to home', async () => {
    setSession('valid-token', { id: '1', email: 'test@example.com' })

    await router.push('/auth')
    expect(router.currentRoute.value.name).toBe('guest.home')
  })
})
