import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getCurrentUser, getCsrfToken, postAuth } from '@/auth/api'

const jsonResponse = (status: number, body: unknown): Response =>
  ({
    ok: status >= 200 && status < 300,
    status,
    json: vi.fn().mockResolvedValue(body),
  }) as unknown as Response

describe('cookie-auth API client', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn())
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('gets a CSRF token before posting credentials without returning a JWT', async () => {
    const fetchMock = vi.mocked(fetch)
    fetchMock
      .mockResolvedValueOnce(jsonResponse(200, { token: 'csrf-token' }))
      .mockResolvedValueOnce(jsonResponse(204, null))

    await postAuth('/recipe/login', {
      username: 'alice',
      password: 'StrongPass1',
    })

    expect(fetchMock).toHaveBeenNthCalledWith(1, '/recipe/csrf', {
      credentials: 'same-origin',
    })
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      '/recipe/login',
      expect.objectContaining({
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          'X-XSRF-TOKEN': 'csrf-token',
        },
        body: JSON.stringify({
          username: 'alice',
          password: 'StrongPass1',
        }),
      }),
    )
  })

  it('restores a user from the authenticated endpoint without reading a token', async () => {
    const fetchMock = vi.mocked(fetch)
    fetchMock.mockResolvedValueOnce(
      jsonResponse(200, { username: 'alice', email: 'alice@example.com' }),
    )

    await expect(getCurrentUser()).resolves.toEqual({
      id: 'alice',
      username: 'alice',
      email: 'alice@example.com',
    })
    expect(fetchMock).toHaveBeenCalledWith('/recipe/me', {
      credentials: 'same-origin',
    })
  })

  it('treats an expired or missing cookie as a signed-out session', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse(401, null))

    await expect(getCurrentUser()).resolves.toBeNull()
  })

  it('reports duplicate username or email signup clearly', async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce(jsonResponse(200, { token: 'csrf-token' }))
      .mockResolvedValueOnce(jsonResponse(409, null))

    await expect(
      postAuth('/recipe/signup', {
        username: 'alice',
        emailAddress: 'alice@example.com',
        password: 'StrongPass1',
      }),
    ).rejects.toThrow('That username or email is already in use.')
  })

  it('sends logout with CSRF protection so the server can expire the auth cookie', async () => {
    const fetchMock = vi.mocked(fetch)
    fetchMock
      .mockResolvedValueOnce(jsonResponse(200, { token: 'csrf-token' }))
      .mockResolvedValueOnce(jsonResponse(204, null))

    await postAuth('/recipe/logout')

    expect(fetchMock).toHaveBeenNthCalledWith(2, '/recipe/logout', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'X-XSRF-TOKEN': 'csrf-token' },
    })
  })
})
