import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import {
  clearSession,
  isLoggedIn,
  currentUser,
  isSafeRedirect,
  startGithubLogin,
  completeGithubLogin,
  GITHUB_STATE_KEY,
  GITHUB_REDIRECT_KEY,
} from '@/auth'

describe('GitHub sign in', () => {
  let assign: ReturnType<typeof vi.fn<(url: string) => void>>

  beforeEach(() => {
    clearSession()
    sessionStorage.clear()
    assign = vi.fn<(url: string) => void>()
    vi.stubGlobal('location', { origin: 'http://localhost:5173', assign })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
    vi.resetModules()
  })

  it('only allows redirects to paths on this site', () => {
    expect(isSafeRedirect('/profile')).toBe(true)
    expect(isSafeRedirect('//evil.com')).toBe(false)
    expect(isSafeRedirect('https://evil.com')).toBe(false)
    expect(isSafeRedirect(undefined)).toBe(false)
  })

  it('stores a state and the redirect before leaving the site', () => {
    startGithubLogin('/profile')

    const state = sessionStorage.getItem(GITHUB_STATE_KEY)
    expect(state).toBeTruthy()
    expect(sessionStorage.getItem(GITHUB_REDIRECT_KEY)).toBe('/profile')

    //no API URL in tests, so it goes straight to the callback page with a mock code
    const url = new URL(assign.mock.calls[0]![0] as string)
    expect(url.pathname).toBe('/auth/github/callback')
    expect(url.searchParams.get('state')).toBe(state)
  })

  it('does not store an unsafe redirect', () => {
    startGithubLogin('//evil.com')
    expect(sessionStorage.getItem(GITHUB_REDIRECT_KEY)).toBeNull()
  })

  it('sends the browser to GitHub when a backend is configured', async () => {
    vi.stubEnv('VITE_API_URL', 'http://api.test')
    vi.stubEnv('VITE_GITHUB_CLIENT_ID', 'test-client-id')
    vi.resetModules()
    const github = await import('@/auth/github')

    github.startGithubLogin()

    const url = new URL(assign.mock.calls[0]![0] as string)
    expect(url.origin + url.pathname).toBe('https://github.com/login/oauth/authorize')
    expect(url.searchParams.get('client_id')).toBe('test-client-id')
    expect(url.searchParams.get('redirect_uri')).toBe(
      'http://localhost:5173/auth/github/callback',
    )
    expect(url.searchParams.get('scope')).toBe('read:user user:email')
    expect(url.searchParams.get('state')).toBe(sessionStorage.getItem(GITHUB_STATE_KEY))
  })

  it('rejects a callback whose state does not match', async () => {
    sessionStorage.setItem(GITHUB_STATE_KEY, 'expected-state')

    await expect(completeGithubLogin('code', 'other-state')).rejects.toThrow(
      'We could not verify your GitHub sign in, please try again.',
    )
    expect(isLoggedIn.value).toBe(false)
    //the state is single use, so it is cleared even when it fails
    expect(sessionStorage.getItem(GITHUB_STATE_KEY)).toBeNull()
  })

  it('rejects a callback when no sign in was started', async () => {
    await expect(completeGithubLogin('code', 'some-state')).rejects.toThrow('We could not verify your GitHub sign in, please try again.')
    expect(isLoggedIn.value).toBe(false)
  })

  it('signs in and returns the stored redirect when the state matches', async () => {
    sessionStorage.setItem(GITHUB_STATE_KEY, 'state-1')
    sessionStorage.setItem(GITHUB_REDIRECT_KEY, '/profile')

    const { redirect } = await completeGithubLogin('code', 'state-1')

    expect(redirect).toBe('/profile')
    expect(isLoggedIn.value).toBe(true)
    expect(currentUser.value?.email).toBe('github-user@example.com')
  })

  it('posts the code and redirect URI to the backend', async () => {
    vi.stubEnv('VITE_API_URL', 'http://api.test')
    vi.resetModules()
    const github = await import('@/auth/github')
    const session = await import('@/auth/session')

    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue({
      ok: true,
      json: async () => ({ token: 'real-token', user: { id: '42', email: 'dev@example.com' } }),
    } as Response)
    vi.stubGlobal('fetch', fetchMock)
    sessionStorage.setItem(GITHUB_STATE_KEY, 'state-2')

    await github.completeGithubLogin('the-code', 'state-2')

    expect(fetchMock).toHaveBeenCalledWith('http://api.test/api/auth/github', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: 'the-code',
        redirectUri: 'http://localhost:5173/auth/github/callback',
      }),
    })
    expect(session.currentToken.value).toBe('real-token')
  })
})
