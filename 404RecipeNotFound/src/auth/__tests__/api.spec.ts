import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  ApiError,
  addRecipe,
  addRecipePhoto,
  deleteIngredient,
  deleteRecipeReaction,
  getRecipes,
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

  it('throws an ApiError carrying the status, e.g. 409 for a conflict', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(csrf()).mockResolvedValueOnce(jsonResponse(409, null))

    const error = await addRecipe({ title: 'Soup' }).catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect((error as ApiError).status).toBe(409)
  })

  it('uses the message the server sends back when there is one', async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce(csrf())
      .mockResolvedValueOnce(jsonResponse(400, { message: 'Title is required' }))

    await expect(addRecipe({ title: '' })).rejects.toThrow('Title is required')
  })

  it('reads public data without a CSRF token and writes with one', async () => {
    const fetchMock = vi.mocked(fetch)
    fetchMock
      .mockResolvedValueOnce(jsonResponse(200, [{ uuid: 'a', title: 'Salad' }]))
      .mockResolvedValueOnce(csrf())
      .mockResolvedValueOnce(jsonResponse(201, { uuid: 'b', title: 'Soup' }))

    await expect(getRecipes()).resolves.toEqual([{ uuid: 'a', title: 'Salad' }])
    await expect(addRecipe({ title: 'Soup', isPublic: false })).resolves.toMatchObject({
      uuid: 'b',
    })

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
      .mockResolvedValueOnce(
        jsonResponse(200, { uuid: 'aaaaaaaa-0000-4000-8000-000000000001', name: 'Chickpeas' }),
      )
      .mockResolvedValueOnce(csrf())
      .mockResolvedValueOnce(jsonResponse(204, null))

    await expect(
      updateIngredient('aaaaaaaa-0000-4000-8000-000000000001', { name: 'Chickpeas' }),
    ).resolves.toMatchObject({
      name: 'Chickpeas',
    })
    await expect(deleteIngredient('aaaaaaaa-0000-4000-8000-000000000001')).resolves.toBeUndefined()

    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      '/recipe/ingredients/aaaaaaaa-0000-4000-8000-000000000001',
      expect.objectContaining({ method: 'PUT', body: JSON.stringify({ name: 'Chickpeas' }) }),
    )
    expect(fetchMock).toHaveBeenNthCalledWith(
      4,
      '/recipe/ingredients/aaaaaaaa-0000-4000-8000-000000000001',
      {
        method: 'DELETE',
        credentials: 'same-origin',
        headers: { 'X-XSRF-TOKEN': 'csrf-token' },
      },
    )
  })

  it('builds nested recipe paths', async () => {
    const fetchMock = vi.mocked(fetch)
    fetchMock
      .mockResolvedValueOnce(csrf())
      .mockResolvedValueOnce(jsonResponse(201, { uuid: 'cccccccc-0000-4000-8000-000000000003' }))
      .mockResolvedValueOnce(csrf())
      .mockResolvedValueOnce(jsonResponse(204, null))

    await addRecipePhoto('bbbbbbbb-0000-4000-8000-000000000007', {
      imageData: 'aGVsbG8=',
      orderId: 1,
    })
    await deleteRecipeReaction('bbbbbbbb-0000-4000-8000-000000000007')

    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      '/recipe/recipes/bbbbbbbb-0000-4000-8000-000000000007/photos',
      expect.objectContaining({ body: JSON.stringify({ imageData: 'aGVsbG8=', orderId: 1 }) }),
    )
    expect(fetchMock).toHaveBeenNthCalledWith(
      4,
      '/recipe/recipes/bbbbbbbb-0000-4000-8000-000000000007/reactions',
      expect.objectContaining({ method: 'DELETE' }),
    )
  })
})
