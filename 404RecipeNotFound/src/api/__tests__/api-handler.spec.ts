import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  ApiError,
  ApiHandler,
  AuthApiHandler,
  AuthenticatedApiHandler,
  PolicyApiHandler,
  UserApiHandler,
  SessionTokenStore,
  type TokenStore,
} from '@/api'

const json = (status: number, body?: unknown): Response =>
  new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
  })

const csrf = () => json(200, { token: 'csrf-token' })

//an in-memory token store, so tests don't share the app's one
const memoryStore = (): TokenStore => {
  let token: string | null = null
  return {
    get: () => token,
    set: (value) => {
      token = value
    },
    clear: () => {
      token = null
    },
  }
}

//a made up controller, to check what subclasses get from the base classes
class WidgetApiHandler extends AuthenticatedApiHandler {
  constructor(tokens: TokenStore) {
    super('/widget', tokens)
  }
  list(page?: number) {
    return this.get<string[]>('', { query: { page, size: 10, missing: undefined } })
  }
  publicCount() {
    return this.get<number>('/count', { auth: false })
  }
  rename(uuid: string, name: string) {
    return this.patch<{ name: string }>(`/${uuid}`, { name })
  }
  remove(uuid: string) {
    return this.delete(`/${uuid}`)
  }
}

describe('api handlers', () => {
  let fetchMock: ReturnType<typeof vi.fn<typeof fetch>>
  let tokens: TokenStore

  //the options of the nth fetch call
  const sent = (n: number) =>
    fetchMock.mock.calls[n]![1] as RequestInit & { headers: Record<string, string> }

  beforeEach(() => {
    fetchMock = vi.fn<typeof fetch>()
    vi.stubGlobal('fetch', fetchMock)
    tokens = memoryStore()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('every handler is an ApiHandler', () => {
    expect(new AuthApiHandler(tokens)).toBeInstanceOf(ApiHandler)
    expect(new PolicyApiHandler(tokens)).toBeInstanceOf(ApiHandler)
    expect(new WidgetApiHandler(tokens)).toBeInstanceOf(AuthenticatedApiHandler)
  })

  it('logs in with a CSRF token, then stores the JWT it gets back', async () => {
    fetchMock
      .mockResolvedValueOnce(csrf())
      .mockResolvedValueOnce(json(200, { token: 'jwt', expiresIn: 1000 }))
    const auth = new AuthApiHandler(tokens)

    await auth.logIn({ emailAddress: 'a@example.com', password: 'Secret123' })

    expect(fetchMock).toHaveBeenNthCalledWith(1, '/api/v1/auth/csrf', {
      credentials: 'same-origin',
    })
    expect(fetchMock).toHaveBeenNthCalledWith(2, '/api/v1/auth/login', {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'X-CSRF-TOKEN': 'csrf-token',
      },
      body: JSON.stringify({ emailAddress: 'a@example.com', password: 'Secret123' }),
    })
    expect(tokens.get()).toBe('jwt')
  })

  it('sends the JWT as a Bearer token to /auth/me, and never to public endpoints', async () => {
    tokens.set('jwt', 1000)
    fetchMock.mockResolvedValueOnce(json(200, { email: 'a@example.com' }))
    fetchMock.mockResolvedValueOnce(json(200, { name: 'terms-of-use', content: '# Terms' }))

    await new AuthApiHandler(tokens).me()
    await new PolicyApiHandler(tokens).getTermsOfUse()

    expect(sent(0).headers.Authorization).toBe('Bearer jwt')
    expect(fetchMock.mock.calls[1]![0]).toBe('/api/v1/policies/terms-of-use')
    expect(sent(1).headers.Authorization).toBeUndefined()
  })

  it('refuses an authenticated call with no token, without sending it', async () => {
    const error = await new AuthApiHandler(tokens).me().catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect((error as ApiError).status).toBe(401)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('reads the message from a ProblemDetail body', async () => {
    fetchMock.mockResolvedValueOnce(csrf()).mockResolvedValueOnce(
      json(400, {
        type: 'about:blank',
        status: 400,
        detail: 'You must agree to the privacy policy to sign up',
      }),
    )

    const error = (await new AuthApiHandler(tokens)
      .signUp({
        emailAddress: 'a@example.com',
        password: 'Secret123',
        agreedToPrivacyPolicy: false,
        agreedToTermsOfService: true,
      })
      .catch((e: unknown) => e)) as ApiError

    expect(error.message).toBe('You must agree to the privacy policy to sign up')
    expect(error.problem?.status).toBe(400)
  })

  it('drops the token when the backend says the JWT has expired', async () => {
    tokens.set('old', 1000)
    fetchMock.mockResolvedValueOnce(
      json(403, { status: 403, detail: 'JWT expired', Description: 'The JWT token has expired' }),
    )

    await expect(new AuthApiHandler(tokens).me()).rejects.toBeInstanceOf(ApiError)
    expect(tokens.get()).toBeNull()
  })

  it('keeps the token for a 403 that is about permissions, not the token', async () => {
    tokens.set('jwt', 1000)
    fetchMock
      .mockResolvedValueOnce(csrf())
      .mockResolvedValueOnce(json(403, { detail: 'Not the recipe author' }))
    await expect(new WidgetApiHandler(tokens).remove('u1')).rejects.toThrow('Not the recipe author')
    expect(tokens.get()).toBe('jwt')
  })

  it('builds query strings and handles empty responses for subclasses', async () => {
    tokens.set('jwt', 1000)
    fetchMock
      .mockResolvedValueOnce(json(200, ['a']))
      .mockResolvedValueOnce(json(200, 3))
      .mockResolvedValueOnce(csrf())
      .mockResolvedValueOnce(json(204))
    const widgets = new WidgetApiHandler(tokens)

    await expect(widgets.list(2)).resolves.toEqual(['a'])
    await expect(widgets.publicCount()).resolves.toBe(3)
    await expect(widgets.remove('u1')).resolves.toBeUndefined()

    expect(fetchMock.mock.calls[0]![0]).toBe('/api/v1/widget?page=2&size=10')
    expect(sent(0).headers.Authorization).toBe('Bearer jwt')
    expect(sent(1).headers.Authorization).toBeUndefined()
    expect(fetchMock.mock.calls[3]![0]).toBe('/api/v1/widget/u1')
    expect(sent(3).method).toBe('DELETE')
  })

  it('reads the profile picture as a Blob, accepting any type, and null when there is none', async () => {
    tokens.set('jwt', 1000)
    const png = new Uint8Array([137, 80, 78, 71])
    fetchMock
      .mockResolvedValueOnce(
        new Response(png, { status: 200, headers: { 'Content-Type': 'image/png' } }),
      )
      .mockResolvedValueOnce(json(404, { status: 404, detail: 'Profile picture not found' }))
    const users = new UserApiHandler(tokens)

    const picture = await users.getMyProfilePicture()
    expect(picture?.size).toBe(4)
    expect(fetchMock.mock.calls[0]![0]).toBe('/api/v1/user/me/profile-picture')
    expect(sent(0).headers.Accept).toBe('*/*')
    expect(sent(0).headers.Authorization).toBe('Bearer jwt')

    await expect(users.getMyProfilePicture()).resolves.toBeNull()
  })

  it('uploads the profile picture as multipart, letting the browser set the Content-Type', async () => {
    tokens.set('jwt', 1000)
    fetchMock.mockResolvedValueOnce(csrf()).mockResolvedValueOnce(json(204))
    const picture = new File(['x'], 'me.png', { type: 'image/png' })

    await new UserApiHandler(tokens).setProfilePicture(picture)

    expect(fetchMock.mock.calls[1]![0]).toBe('/api/v1/user/me/profile-picture')
    expect(sent(1).method).toBe('PUT')
    expect(sent(1).headers['Content-Type']).toBeUndefined()
    expect(sent(1).headers.Authorization).toBe('Bearer jwt')
    expect((sent(1).body as FormData).get('picture')).toBe(picture)
  })

  it('turns a network failure into an ApiError with status 0', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'))

    const error = (await new PolicyApiHandler(tokens)
      .getPrivacyPolicy()
      .catch((e: unknown) => e)) as ApiError

    expect(error).toBeInstanceOf(ApiError)
    expect(error.isNetworkError).toBe(true)
  })
})

describe('SessionTokenStore', () => {
  it('keeps the token in sessionStorage until it expires', () => {
    let now = 1_000
    const store = new SessionTokenStore(sessionStorage, () => now)
    store.set('jwt', 500)

    //a new store, like after a page reload
    expect(new SessionTokenStore(sessionStorage, () => now).get()).toBe('jwt')
    expect(localStorage).toHaveLength(0)

    now = 1_500
    expect(store.get()).toBeNull()
    expect(sessionStorage).toHaveLength(0)
  })

  it('still works in memory when storage is unavailable', () => {
    const store = new SessionTokenStore(null)
    store.set('jwt', 1000)
    expect(store.get()).toBe('jwt')
    store.clear()
    expect(store.get()).toBeNull()
  })
})
