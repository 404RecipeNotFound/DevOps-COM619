import { vi } from 'vitest'
import { FakeBackend } from './fake-backend'
import type { AuthUser } from '@/auth/types'

//swaps fetch for a fresh fake backend, call vi.unstubAllGlobals() in afterEach to put the real one back
export const useFakeBackend = () => {
  const backend = new FakeBackend()
  vi.stubGlobal('fetch', backend.fetch)
  return backend
}

//an account that has set up its profile and is signed in, which is what most features need
export const addSignedInChef = (backend: FakeBackend, username = 'chef') => {
  const account = backend.addAccount({
    username,
    profile: { firstName: 'Chef', surname: username === 'chef' ? 'John' : username },
  })
  backend.signIn(username)
  return account
}

//a signed in user for tests that set the session directly, without going through the backend
export const testUser = (overrides: Partial<AuthUser> = {}): AuthUser => ({
  id: 'chef',
  username: 'chef',
  email: 'chef@example.com',
  profileId: 1,
  ...overrides,
})
