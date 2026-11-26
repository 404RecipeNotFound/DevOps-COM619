import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuthUser } from '@/auth/types'

const api = vi.hoisted(() => ({
  getCurrentUser: vi.fn(),
  mockAuth: vi.fn(),
  postAuth: vi.fn(),
}))

vi.mock('@/auth/api', () => ({
  USE_MOCK_AUTH: false,
  ...api,
}))

import { executeLogin } from '@/auth/login'
import { executeRegister } from '@/auth/register'
import { clearSession, currentUser } from '@/auth/session'

const serverUser: AuthUser = {
  id: 'alice',
  username: 'alice',
  email: 'alice@example.com',
}

describe('backend auth workflows', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    clearSession()
    api.getCurrentUser.mockResolvedValue(serverUser)
  })

  it('logs in with the username and reads the HttpOnly-cookie session', async () => {
    await executeLogin({ username: 'alice', password: 'StrongPass1' })

    expect(api.postAuth).toHaveBeenCalledWith('/recipe/login', {
      username: 'alice',
      password: 'StrongPass1',
    })
    expect(api.getCurrentUser).toHaveBeenCalledOnce()
    expect(currentUser.value).toEqual(serverUser)
  })

  it('registers with distinct username and email, then logs in with the username', async () => {
    await executeRegister({
      username: 'alice',
      email: 'alice@example.com',
      password: 'StrongPass1',
    })

    expect(api.postAuth).toHaveBeenNthCalledWith(1, '/recipe/signup', {
      username: 'alice',
      emailAddress: 'alice@example.com',
      password: 'StrongPass1',
    })
    expect(api.postAuth).toHaveBeenNthCalledWith(2, '/recipe/login', {
      username: 'alice',
      password: 'StrongPass1',
    })
    expect(currentUser.value).toEqual(serverUser)
  })
})
