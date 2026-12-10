import { describe, it, expect, vi } from 'vitest'
import { useInteraction } from '@/composables/use-interaction'

describe('useInteraction', () => {
  it('toggles the count on and off when nothing needs saving', async () => {
    const like = useInteraction(4)

    await like.toggle()
    expect(like.count.value).toBe(5)
    expect(like.isActive.value).toBe(true)

    await like.toggle()
    expect(like.count.value).toBe(4)
    expect(like.isActive.value).toBe(false)
  })

  it('starts active when asked, so the first toggle takes one off', async () => {
    const like = useInteraction(3, { initiallyActive: true })

    await like.toggle()

    expect(like.count.value).toBe(2)
    expect(like.isActive.value).toBe(false)
  })

  it('saves the new state, moving the count straight away', async () => {
    let finish!: () => void
    const onToggle = vi.fn<(active: boolean) => Promise<void>>(
      () => new Promise<void>((resolve) => (finish = resolve)),
    )
    const like = useInteraction(0, { onToggle })

    const pending = like.toggle()
    expect(like.count.value).toBe(1)
    expect(like.busy.value).toBe(true)
    expect(onToggle).toHaveBeenCalledWith(true)

    finish()
    await pending
    expect(like.busy.value).toBe(false)
    expect(like.error.value).toBe('')
  })

  it('ignores clicks while a save is still going', async () => {
    let finish!: () => void
    const onToggle = vi.fn<(active: boolean) => Promise<void>>(
      () => new Promise<void>((resolve) => (finish = resolve)),
    )
    const like = useInteraction(0, { onToggle })

    const pending = like.toggle()
    await like.toggle()
    finish()
    await pending

    expect(onToggle).toHaveBeenCalledTimes(1)
    expect(like.count.value).toBe(1)
  })

  it('puts the count back and shows the error when saving fails', async () => {
    const like = useInteraction(2, { onToggle: () => Promise.reject(new Error('Offline')) })

    await like.toggle()

    expect(like.count.value).toBe(2)
    expect(like.isActive.value).toBe(false)
    expect(like.error.value).toBe('Offline')
    expect(like.busy.value).toBe(false)
  })

  it('falls back to a general message when the failure is not an Error', async () => {
    const like = useInteraction(0, { onToggle: () => Promise.reject('nope') })

    await like.toggle()

    expect(like.error.value).toBe('Something went wrong, please try again.')
  })

  it('clears the last error on the next try', async () => {
    const onToggle = vi
      .fn<(active: boolean) => Promise<void>>()
      .mockRejectedValueOnce(new Error('Offline'))
      .mockResolvedValue(undefined)
    const like = useInteraction(0, { onToggle })

    await like.toggle()
    await like.toggle()

    expect(like.error.value).toBe('')
    expect(like.count.value).toBe(1)
  })
})
