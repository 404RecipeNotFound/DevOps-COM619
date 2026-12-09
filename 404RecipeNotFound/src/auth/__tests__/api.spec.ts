import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  ApiError,
  addRecipePhoto,
  addRecipeReaction,
  createRecipeDraft,
  deleteRecipeReaction,
  getMe,
  getRecipe,
  getUserStats,
  login,
  signup,
} from '@/auth/api'
import { clearToken, getToken, setToken } from '@/auth/token'

const respond = (status: number, body?: unknown) =>
  vi
    .mocked(fetch)
    .mockResolvedValueOnce(
      new Response(body === undefined ? null : JSON.stringify(body), { status }),
    )

describe('backend API client', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn())
    clearToken()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('logs in with an email address and gives back the token', async () => {
    respond(200, { token: 'jwt', expiresIn: 1000 })

    await expect(
      login({ emailAddress: 'alice@example.com', password: 'StrongPass1' }),
    ).resolves.toEqual({ token: 'jwt', expiresIn: 1000 })

    expect(fetch).toHaveBeenCalledWith('/api/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ emailAddress: 'alice@example.com', password: 'StrongPass1' }),
    })
  })

  it('signs up with a name, email address and password', async () => {
    respond(200, { uuid: 'a' })
    const details = {
      emailAddress: 'alice@example.com',
      password: 'StrongPass1',
      firstName: 'Alice',
      surname: 'Smith',
    }

    await signup(details)

    expect(fetch).toHaveBeenCalledWith(
      '/api/v1/auth/signup',
      expect.objectContaining({ method: 'POST', body: JSON.stringify(details) }),
    )
  })

  it('sends the token with every request once signed in', async () => {
    setToken('jwt', 1000)
    respond(200, { uuid: 'r1' })

    await getRecipe('r1')

    expect(fetch).toHaveBeenCalledWith('/recipe/r1', {
      method: 'GET',
      headers: { Authorization: 'Bearer jwt' },
    })
  })

  it('throws the token away once it expires instead of sending it', async () => {
    vi.useFakeTimers()
    setToken('jwt', 1000)
    vi.advanceTimersByTime(1000)
    respond(403)

    await expect(getRecipe('r1')).rejects.toBeInstanceOf(ApiError)

    expect(fetch).toHaveBeenCalledWith('/recipe/r1', { method: 'GET', headers: {} })
    expect(getToken()).toBeNull()
    expect(localStorage.getItem('auth.token')).toBeNull()
  })

  it('throws an ApiError with the status and the reason the server gave', async () => {
    respond(400, { status: 400, detail: 'A published recipe needs a yield' })

    const error = await createRecipeDraft({ title: 'Toast' }).catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 400, message: 'A published recipe needs a yield' })
  })

  it('treats a token the backend refuses, or ignores, as signed out', async () => {
    respond(403)
    await expect(getMe()).resolves.toBeNull()
    respond(401)
    await expect(getMe()).resolves.toBeNull()
    respond(200)
    await expect(getMe()).resolves.toBeNull()
  })

  it('uploads photos as form data, leaving the content type to the browser', async () => {
    respond(201, { uuid: 'p1' })

    await addRecipePhoto('r1', new Blob(['image'], { type: 'image/png' }))

    const [path, init] = vi.mocked(fetch).mock.calls[0]!
    expect(path).toBe('/recipe/r1/photos')
    expect(init?.headers).toEqual({})
    expect((init!.body as FormData).get('photo')).toBeInstanceOf(Blob)
  })

  it('adds and removes reactions, handling an empty 204', async () => {
    respond(200, { likesCount: 1 })
    respond(204)

    await expect(addRecipeReaction('r1', 'like')).resolves.toEqual({ likesCount: 1 })
    await expect(deleteRecipeReaction('r1', 'favourite')).resolves.toBeUndefined()

    expect(fetch).toHaveBeenNthCalledWith(1, '/recipe/r1/reactions/like', {
      method: 'PUT',
      headers: {},
    })
    expect(fetch).toHaveBeenNthCalledWith(2, '/recipe/r1/reactions/favourite', {
      method: 'DELETE',
      headers: {},
    })
  })

  it('asks for stats in a time zone', async () => {
    respond(200, {})

    await getUserStats(15, 'Europe/London')

    expect(vi.mocked(fetch).mock.calls[0]![0]).toBe(
      '/recipe/me/stats?days=15&timeZone=Europe%2FLondon',
    )
  })
})
