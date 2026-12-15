import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import {
  AVATAR_TTL_MS,
  clearAvatarCache,
  getAvatar,
  refreshAvatar,
} from '@/services/avatar-cache'

const png = (text = 'x') => new Blob([text], { type: 'image/png' })

//forgets what's in memory but keeps sessionStorage, like reloading the page
const reload = async () => {
  vi.resetModules()
  return import('@/services/avatar-cache')
}

describe('avatar cache', () => {
  beforeEach(() => {
    clearAvatarCache()
    sessionStorage.clear()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('fetches each picture once, even when asked for at the same time', async () => {
    const fetcher = vi.fn(async () => png())

    const [a, b] = await Promise.all([getAvatar('u1', fetcher), getAvatar('u1', fetcher)])
    await getAvatar('u1', fetcher)

    expect(a).toMatch(/^data:image\/png;base64,/)
    expect(b).toBe(a)
    expect(fetcher).toHaveBeenCalledTimes(1)
  })

  it('remembers that a user has no picture', async () => {
    const fetcher = vi.fn(async () => null)

    expect(await getAvatar('u1', fetcher)).toBeUndefined()
    expect(await getAvatar('u1', fetcher)).toBeUndefined()
    expect(fetcher).toHaveBeenCalledTimes(1)
  })

  it('keeps pictures across a page reload, in sessionStorage only', async () => {
    const url = await getAvatar('u1', async () => png())

    const fresh = await reload()
    const fetcher = vi.fn(async () => png('other'))

    expect(await fresh.getAvatar('u1', fetcher)).toBe(url)
    expect(fetcher).not.toHaveBeenCalled()
    expect(localStorage).toHaveLength(0)
  })

  it('fetches again once a picture is too old', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    const fetcher = vi.fn(async () => png())
    await getAvatar('u1', fetcher)

    vi.setSystemTime(Date.now() + AVATAR_TTL_MS + 1)
    await getAvatar('u1', fetcher)

    expect(fetcher).toHaveBeenCalledTimes(2)
  })

  it('refreshAvatar ignores the cache and keeps the new picture', async () => {
    const old = await getAvatar('u1', async () => png('old'))

    const updated = await refreshAvatar('u1', async () => png('new'))
    const fetcher = vi.fn(async () => png('newer'))

    expect(updated).not.toBe(old)
    expect(await getAvatar('u1', fetcher)).toBe(updated)
    expect(fetcher).not.toHaveBeenCalled()
  })

  it("doesn't cache a failed fetch", async () => {
    const failing = vi.fn(async (): Promise<Blob | null> => {
      throw new Error('offline')
    })

    expect(await getAvatar('u1', failing)).toBeUndefined()
    expect(await getAvatar('u1', async () => png())).toMatch(/^data:image\/png/)
  })

  it('clearAvatarCache forgets everything, sessionStorage too', async () => {
    await getAvatar('u1', async () => png())

    clearAvatarCache()
    const fetcher = vi.fn(async () => png())
    await getAvatar('u1', fetcher)

    expect(fetcher).toHaveBeenCalledTimes(1)
    clearAvatarCache()
    expect(sessionStorage).toHaveLength(0)
  })
})
