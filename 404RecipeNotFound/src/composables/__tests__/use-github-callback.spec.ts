import { describe, it, expect, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import router from '@/router'
import { useGithubCallback } from '@/composables/use-github-callback'
import { clearSession, isLoggedIn, GITHUB_STATE_KEY, GITHUB_REDIRECT_KEY } from '@/auth'

describe('useGithubCallback composable', () => {
  beforeEach(async () => {
    setActivePinia(createPinia())
    clearSession()
    sessionStorage.clear()
    await router.push('/')
  })

  it('shows a message when the user cancels on GitHub', async () => {
    await router.push('/auth/github/callback?error=access_denied')
    const { error, complete } = useGithubCallback()

    await complete()

    expect(error.value).toBe('GitHub sign in was cancelled.')
    expect(isLoggedIn.value).toBe(false)
  })

  it('shows a message when the code or state is missing', async () => {
    await router.push('/auth/github/callback')
    const { error, complete } = useGithubCallback()

    await complete()

    expect(error.value).toBe('This sign in link is not valid, please try again.')
  })

  it('shows a message when the state does not match', async () => {
    sessionStorage.setItem(GITHUB_STATE_KEY, 'expected')
    await router.push('/auth/github/callback?code=abc&state=wrong')
    const { error, complete } = useGithubCallback()

    await complete()

    expect(error.value).toBe('We could not verify your GitHub sign in, please try again.')
    expect(isLoggedIn.value).toBe(false)
  })

  it('signs in and goes home', async () => {
    sessionStorage.setItem(GITHUB_STATE_KEY, 'good')
    await router.push('/auth/github/callback?code=abc&state=good')
    const { error, complete } = useGithubCallback()

    await complete()

    expect(error.value).toBe('')
    expect(isLoggedIn.value).toBe(true)
    expect(router.currentRoute.value.name).toBe('guest.home')
  })

  it('signs in and goes back to the page they came from', async () => {
    sessionStorage.setItem(GITHUB_STATE_KEY, 'good')
    sessionStorage.setItem(GITHUB_REDIRECT_KEY, '/profile')
    await router.push('/auth/github/callback?code=abc&state=good')
    const { complete } = useGithubCallback()

    await complete()

    expect(router.currentRoute.value.name).toBe('user.profile')
  })
})
