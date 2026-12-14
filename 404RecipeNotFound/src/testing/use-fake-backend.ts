import { vi } from 'vitest'
import { FakeBackend, userUuid } from './fake-backend'
import type { AuthUser } from '@/auth/types'
import { tokenStore } from '@/api/core/token-store'

//swaps fetch for a fresh fake backend, call vi.unstubAllGlobals() in afterEach to put the real one back.
//backend.signIn(username) also puts that account's JWT in the app's token store, as if they had signed in
export const useFakeBackend = () => {
  const backend = new FakeBackend()
  tokenStore.clear()
  const signIn = backend.signIn.bind(backend)
  backend.signIn = (username: string) => {
    const token = signIn(username)
    tokenStore.set(token, backend.tokenLifetime)
    return token
  }
  vi.stubGlobal('fetch', backend.fetch)
  return backend
}

//a named, signed in account, which is what most features need
export const addSignedInChef = (backend: FakeBackend, username = 'chef') => {
  const account = backend.addAccount({
    username,
    firstName: 'Chef',
    surname: username === 'chef' ? 'John' : username,
  })
  backend.signIn(username)
  return account
}

//a signed in user for tests that set the session directly, without going through the backend
export const testUser = (overrides: Partial<AuthUser> = {}): AuthUser => ({
  //the same uuid the fake backend gives the chef account
  id: userUuid('chef'),
  username: 'chef@example.com',
  email: 'chef@example.com',
  ...overrides,
})
