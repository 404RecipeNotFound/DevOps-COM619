import type { AuthResponse } from './types'
import { postAuth } from './api'
import { setSession } from './session'

const API_URL = import.meta.env.VITE_API_URL as string | undefined
const CLIENT_ID = import.meta.env.VITE_GITHUB_CLIENT_ID as string | undefined

export const GITHUB_STATE_KEY = 'auth.github.state'
export const GITHUB_REDIRECT_KEY = 'auth.github.redirect'
export const GITHUB_CALLBACK_PATH = 'auth/github/callback'

//only allow redirects to paths on this site, '//evil.com' would otherwise count as a path
export const isSafeRedirect = (redirect: unknown): redirect is string =>
  typeof redirect === 'string' && redirect.startsWith('/') && !redirect.startsWith('//')

//this must match the "Authorization callback URL" set on the GitHub OAuth app
export const githubCallbackUrl = (): string =>
  `${window.location.origin}${import.meta.env.BASE_URL}${GITHUB_CALLBACK_PATH}`

//sends the browser to GitHub, which comes back to the callback page with a code and the state
export const startGithubLogin = (redirect?: unknown): void => {
  const state = crypto.randomUUID()
  sessionStorage.setItem(GITHUB_STATE_KEY, state)
  if (isSafeRedirect(redirect)) {
    sessionStorage.setItem(GITHUB_REDIRECT_KEY, redirect)
  } else {
    sessionStorage.removeItem(GITHUB_REDIRECT_KEY)
  }

  //no backend to swap the code with, so skip GitHub and go straight to the callback page
  if (!API_URL) {
    const params = new URLSearchParams({ code: 'mock-code', state })
    window.location.assign(`${githubCallbackUrl()}?${params}`)
    return
  }

  if (!CLIENT_ID) {
    throw new Error('GitHub sign in is not available right now.')
  }

  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    redirect_uri: githubCallbackUrl(),
    scope: 'read:user user:email',
    state,
  })
  window.location.assign(`https://github.com/login/oauth/authorize?${params}`)
}

const mockGithubAuth = async (): Promise<AuthResponse> => {
  await new Promise((resolve) => setTimeout(resolve, 500))
  return {
    token: 'mock-token',
    user: {
      id: 'mock-github-user',
      email: 'github-user@example.com',
      name: 'GitHub User',
      createdAt: new Date().toISOString(),
    },
  }
}

//checks the state matches the one we sent, then has the backend swap the code for a session
export const completeGithubLogin = async (
  code: string,
  state: string,
): Promise<{ response: AuthResponse; redirect: string | null }> => {
  const expectedState = sessionStorage.getItem(GITHUB_STATE_KEY)
  const redirect = sessionStorage.getItem(GITHUB_REDIRECT_KEY)
  sessionStorage.removeItem(GITHUB_STATE_KEY)
  sessionStorage.removeItem(GITHUB_REDIRECT_KEY)

  if (!expectedState || expectedState !== state) {
    throw new Error('We could not verify your GitHub sign in, please try again.')
  }

  const response = API_URL
    ? await postAuth('/api/auth/github', { code, redirectUri: githubCallbackUrl() })
    : await mockGithubAuth()

  setSession(response.token, response.user)
  return { response, redirect: isSafeRedirect(redirect) ? redirect : null }
}
