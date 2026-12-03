import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  ApiError,
  addRecipe,
  addRecipePhoto,
  deleteIngredient,
  deleteRecipeReaction,
  getMe,
  getRecipes,
  login,
  logout,
  signup,
  updateIngredient,
} from '@/auth/api'

const jsonResponse = (status: number, body: unknown): Response =>
  ({
    ok: status >= 200 && status < 300,
    status,
    json: vi.fn().mockResolvedValue(body),
    text: vi.fn().mockResolvedValue(body === null ? '' : JSON.stringify(body)),
  }) as unknown as Response

const csrf = () => jsonResponse(200, { token: 'csrf-token' })

describe('backend API client', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn())
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('gets a CSRF token before logging in, and sends the cookie instead of reading a JWT', async () => {
    const fetchMock = vi.mocked(fetch)
    fetchMock.mockResolvedValueOnce(csrf()).mockResolvedValueOnce(jsonResponse(204, null))

    await expect(login({ username: 'alice', password: 'StrongPass1' })).resolves.toBeUndefined()

    expect(fetchMock).toHaveBeenNthCalledWith(1, '/recipe/csrf', { credentials: 'same-origin' })
    expect(fetchMock).toHaveBeenNthCalledWith(2, '/recipe/login', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'X-XSRF-TOKEN': 'csrf-token' },
      body: JSON.stringify({ username: 'alice', password: 'StrongPass1' }),
    })
  })

  it('signs up with username, emailAddress and password', async () => {
    const fetchMock = vi.mocked(fetch)
    fetchMock.mockResolvedValueOnce(csrf()).mockResolvedValueOnce(jsonResponse(200, null))

    await signup({ username: 'alice', emailAddress: 'alice@example.com', password: 'StrongPass1' })

    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      '/recipe/signup',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          username: 'alice',
          emailAddress: 'alice@example.com',
          password: 'StrongPass1',
        }),
      }),
    )
  })

  it('throws an ApiError carrying the status, e.g. 409 for a taken username', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(csrf()).mockResolvedValueOnce(jsonResponse(409, null))

    const error = await signup({
      username: 'alice',
      emailAddress: 'alice@example.com',
      password: 'StrongPass1',
    }).catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect((error as ApiError).status).toBe(409)
  })

  it('uses the message the server sends back when there is one', async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce(csrf())
      .mockResolvedValueOnce(jsonResponse(400, { message: 'Title is required' }))

    await expect(addRecipe({ title: '' })).rejects.toThrow('Title is required')
  })

  it('sends logout with CSRF and no body', async () => {
    const fetchMock = vi.mocked(fetch)
    fetchMock.mockResolvedValueOnce(csrf()).mockResolvedValueOnce(jsonResponse(204, null))

    await logout()

    expect(fetchMock).toHaveBeenNthCalledWith(2, '/recipe/logout', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'X-XSRF-TOKEN': 'csrf-token' },
    })
  })

  it('returns the current account from /recipe/me', async () => {
    const fetchMock = vi.mocked(fetch)
    const me = { username: 'alice', email: 'alice@example.com', profileId: null }
    fetchMock.mockResolvedValueOnce(jsonResponse(200, me))

    await expect(getMe()).resolves.toEqual(me)
    expect(fetchMock).toHaveBeenCalledWith('/recipe/me', {
      method: 'GET',
      credentials: 'same-origin',
      headers: {},
    })
  })

  it('treats a missing or expired cookie as signed out', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse(401, null))

    await expect(getMe()).resolves.toBeNull()
  })

  it('reads public data without a CSRF token and writes with one', async () => {
    const fetchMock = vi.mocked(fetch)
    fetchMock
      .mockResolvedValueOnce(jsonResponse(200, [{ id: 1, uuid: 'a', title: 'Salad' }]))
      .mockResolvedValueOnce(csrf())
      .mockResolvedValueOnce(jsonResponse(201, { id: 2, uuid: 'b', title: 'Soup' }))

    await expect(getRecipes()).resolves.toEqual([{ id: 1, uuid: 'a', title: 'Salad' }])
    await expect(addRecipe({ title: 'Soup', isPublic: false })).resolves.toMatchObject({ id: 2 })

    expect(fetchMock).toHaveBeenNthCalledWith(1, '/recipe/recipes', {
      method: 'GET',
      credentials: 'same-origin',
      headers: {},
    })
    expect(fetchMock).toHaveBeenNthCalledWith(3, '/recipe/recipes', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'X-XSRF-TOKEN': 'csrf-token' },
      body: JSON.stringify({ title: 'Soup', isPublic: false }),
    })
  })

  it('uses CSRF-protected PUT and DELETE, and handles empty 204 responses', async () => {
    const fetchMock = vi.mocked(fetch)
    fetchMock
      .mockResolvedValueOnce(csrf())
      .mockResolvedValueOnce(jsonResponse(200, { id: 1, uuid: 'a', name: 'Chickpeas' }))
      .mockResolvedValueOnce(csrf())
      .mockResolvedValueOnce(jsonResponse(204, null))

    await expect(updateIngredient(1, { name: 'Chickpeas' })).resolves.toMatchObject({
      name: 'Chickpeas',
    })
    await expect(deleteIngredient(1)).resolves.toBeUndefined()

    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      '/recipe/ingredients/1',
      expect.objectContaining({ method: 'PUT', body: JSON.stringify({ name: 'Chickpeas' }) }),
    )
    expect(fetchMock).toHaveBeenNthCalledWith(4, '/recipe/ingredients/1', {
      method: 'DELETE',
      credentials: 'same-origin',
      headers: { 'X-XSRF-TOKEN': 'csrf-token' },
    })
  })

  it('builds nested recipe paths', async () => {
    const fetchMock = vi.mocked(fetch)
    fetchMock
      .mockResolvedValueOnce(csrf())
      .mockResolvedValueOnce(jsonResponse(201, { id: 3 }))
      .mockResolvedValueOnce(csrf())
      .mockResolvedValueOnce(jsonResponse(204, null))

    await addRecipePhoto(7, { imageData: 'aGVsbG8=', orderId: 1 })
    await deleteRecipeReaction(7)

    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      '/recipe/recipes/7/photos',
      expect.objectContaining({ body: JSON.stringify({ imageData: 'aGVsbG8=', orderId: 1 }) }),
    )
    expect(fetchMock).toHaveBeenNthCalledWith(
      4,
      '/recipe/recipes/7/reactions',
      expect.objectContaining({ method: 'DELETE' }),
    )
  })
})
