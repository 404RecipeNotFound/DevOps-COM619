import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { flushPromises } from '@vue/test-utils'
import { useMyRecipes } from '@/composables/use-my-recipes'
import { clearSession, refreshSession, setSession } from '@/auth'
import { addSignedInChef, testUser, useFakeBackend } from '@/testing/use-fake-backend'
import type { FakeBackend } from '@/testing/fake-backend'

describe('useMyRecipes', () => {
  let backend: FakeBackend

  beforeEach(() => {
    setActivePinia(createPinia())
    clearSession()
    backend = useFakeBackend()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('lists drafts first, then the rest alphabetically', async () => {
    const me = addSignedInChef(backend).profileId!
    await refreshSession()
    backend.addRecipe(me, { title: 'Toast' })
    backend.addRecipe(me, { title: 'Apple pie' })

    const { recipes, loading } = useMyRecipes()
    expect(loading.value).toBe(true)
    await flushPromises()

    expect(recipes.value.map((r) => r.title)).toEqual(['Apple pie', 'Toast'])
    expect(loading.value).toBe(false)
  })

  it('does not ask the backend for anything before there is a profile', async () => {
    setSession(testUser({ profileId: null }))
    const before = backend.requests.length

    const { recipes, loading } = useMyRecipes()
    await flushPromises()

    expect(recipes.value).toEqual([])
    expect(loading.value).toBe(false)
    expect(backend.requests).toHaveLength(before)
  })

  it('shows the error when loading fails, and can try again', async () => {
    addSignedInChef(backend)
    await refreshSession()
    vi.spyOn(backend, 'handle').mockReturnValueOnce({ status: 500, body: { message: 'Down' } })

    const { error, load } = useMyRecipes()
    await flushPromises()
    expect(error.value).not.toBe('')

    await load()
    expect(error.value).toBe('')
  })
})
