import { vi } from 'vitest'
import { FakeBackend, type FakeAccount } from './fake-backend'
import { clearSession, refreshSession } from '@/auth/session'
import { setToken } from '@/auth/token'
import type { AuthUser } from '@/auth/types'

//swaps fetch for a fresh fake backend with nobody signed in, call vi.unstubAllGlobals() in afterEach to put the real
//one back
export const useFakeBackend = () => {
  const backend = new FakeBackend()
  vi.stubGlobal('fetch', backend.fetch)
  localStorage.clear()
  clearSession()
  return backend
}

//signs in on the page the way a real login does, without going through the form
export const signInAs = async (backend: FakeBackend, account: FakeAccount) => {
  setToken(backend.tokenFor(account), 3_600_000)
  await refreshSession()
}

//a signed in user for tests that set the session directly, without going through the backend
export const testUser = (overrides: Partial<AuthUser> = {}): AuthUser => ({
  id: 'chef-id',
  email: 'chef@example.com',
  firstName: 'Chef',
  surname: 'John',
  name: 'Chef John',
  ...overrides,
})
