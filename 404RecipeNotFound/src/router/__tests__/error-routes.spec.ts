import { describe, it, expect, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import router from '@/router'
import { clearSession } from '@/auth'

describe('Error routes', () => {
  beforeEach(async () => {
    setActivePinia(createPinia())
    clearSession()
    await router.push('/')
  })

  it('shows the 404 page for a URL that does not exist, keeping the URL', async () => {
    await router.push('/this/page/does-not-exist')
    expect(router.currentRoute.value.name).toBe('error.not-found')
    expect(router.currentRoute.value.fullPath).toBe('/this/page/does-not-exist')
    expect(document.title).toContain('Recipe not found')
  })

  it('does not catch routes that exist', async () => {
    await router.push('/recipes/123')
    expect(router.currentRoute.value.name).toBe('guest.recipe')
  })

  it('shows the forbidden page at /forbidden', async () => {
    await router.push('/forbidden')
    expect(router.currentRoute.value.name).toBe('error.forbidden')
    expect(document.title).toContain('Forbidden')
  })
})
