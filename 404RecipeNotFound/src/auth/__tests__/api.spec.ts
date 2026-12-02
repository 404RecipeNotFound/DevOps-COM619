import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  addRecipe,
  deleteIngredient,
  getCurrentUser,
  getCsrfToken,
  getRecipes,
  postAuth,
  updateIngredient,
} from '@/auth/api'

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

  it('fetches recipes and adds a recipe with a CSRF-protected cookie request', async () => {
    const fetchMock = vi.mocked(fetch)
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse(200, [{ id: 1, uuid: 'recipe-uuid', title: 'Salad', is_public: true }]),
      )
      .mockResolvedValueOnce(jsonResponse(200, { token: 'csrf-token' }))
      .mockResolvedValueOnce(
        jsonResponse(201, { id: 2, uuid: 'new-recipe-uuid', title: 'Soup', is_public: false }),
      )

    await expect(getRecipes()).resolves.toEqual([
      { id: 1, uuid: 'recipe-uuid', title: 'Salad', is_public: true },
    ])
    await expect(addRecipe({ title: 'Soup', isPublic: false })).resolves.toEqual({
      id: 2,
      uuid: 'new-recipe-uuid',
      title: 'Soup',
      is_public: false,
    })

    expect(fetchMock).toHaveBeenNthCalledWith(1, '/recipe/recipes', {
      method: 'GET',
      credentials: 'same-origin',
      headers: {},
    })
    expect(fetchMock).toHaveBeenNthCalledWith(3, '/recipe/recipes', {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        'X-XSRF-TOKEN': 'csrf-token',
      },
      body: JSON.stringify({ title: 'Soup', isPublic: false }),
    })
  })

  it('uses CSRF-protected PUT and DELETE requests and handles empty delete responses', async () => {
    const fetchMock = vi.mocked(fetch)
    fetchMock
      .mockResolvedValueOnce(jsonResponse(200, { token: 'csrf-token' }))
      .mockResolvedValueOnce(
        jsonResponse(200, {
          id: 1,
          uuid: 'ingredient-uuid',
          name: 'Chickpeas',
          description: 'Legume',
        }),
      )
      .mockResolvedValueOnce(jsonResponse(200, { token: 'csrf-token' }))
      .mockResolvedValueOnce(jsonResponse(204, null))

    await expect(
      updateIngredient(1, { name: 'Chickpeas', description: 'Legume' }),
    ).resolves.toMatchObject({ name: 'Chickpeas' })
    await expect(deleteIngredient(1)).resolves.toBeUndefined()

    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      '/recipe/ingredients/1',
      expect.objectContaining({
        method: 'PUT',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          'X-XSRF-TOKEN': 'csrf-token',
        },
        body: JSON.stringify({ name: 'Chickpeas', description: 'Legume' }),
      }),
    )
    expect(fetchMock).toHaveBeenNthCalledWith(4, '/recipe/ingredients/1', {
      method: 'DELETE',
      credentials: 'same-origin',
      headers: { 'X-XSRF-TOKEN': 'csrf-token' },
    })
  })
})
