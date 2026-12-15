import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useProfileForm, AVATAR_MAX_BYTES } from '@/composables/use-profile-form'
import { clearSession, refreshSession, setSession } from '@/auth'
import { addSignedInChef, testUser, useFakeBackend } from '@/testing/use-fake-backend'
import { withSetup } from '@/testing/with-setup'
import type { FakeBackend } from '@/testing/fake-backend'

const image = (type = 'image/png', size = 10) =>
  new File([new Uint8Array(size)], 'avatar', { type })

describe('useProfileForm', () => {
  let backend: FakeBackend

  beforeEach(() => {
    setActivePinia(createPinia())
    clearSession()
    backend = useFakeBackend()
    //jsdom has no object URLs
    vi.stubGlobal(
      'URL',
      Object.assign(URL, { createObjectURL: vi.fn<(obj: Blob) => string>(() => 'blob:preview') }),
    )
    URL.revokeObjectURL = vi.fn<(url: string) => void>()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  const signedIn = async () => {
    const account = addSignedInChef(backend)
    await refreshSession()
    const [form] = withSetup(useProfileForm)
    return { form, account }
  }

  it('shows the signed in user, with their name read-only', async () => {
    const { form } = await signedIn()

    expect(form.fullName.value).toBe('Chef John')
    expect(form.displayName.value).toBe('Chef John')
    expect(form.memberSince.value).not.toBe('')
    expect(form.hasChanges.value).toBe(false)
  })

  it('falls back to the username (the email), then ?, when there is no name', () => {
    setSession(testUser({ name: undefined }))
    const [form] = withSetup(useProfileForm)
    expect(form.fullName.value).toBe('')
    expect(form.displayName.value).toBe('chef@example.com')

    clearSession()
    expect(form.displayName.value).toBe('?')
  })

  it('only takes JPG or PNG pictures under 2MB, which the backend accepts', async () => {
    const { form } = await signedIn()

    form.selectAvatar(image('image/webp'))
    expect(form.error.value).toBe('Please choose a JPG or PNG image.')

    form.selectAvatar(image('image/png', AVATAR_MAX_BYTES + 1))
    expect(form.error.value).toBe('Please choose an image smaller than 2MB.')
    expect(form.hasChanges.value).toBe(false)

    form.selectAvatar(image('image/jpeg'))
    expect(form.error.value).toBe('')
    expect(form.avatarSrc.value).toBe('blob:preview')
    expect(form.hasChanges.value).toBe(true)
  })

  it('uploads the picture to /api/v1/user/me/profile-picture and shows it', async () => {
    const { form, account } = await signedIn()

    form.selectAvatar(image('image/png'))
    await form.submit()

    const upload = backend.requests.find(
      (r) => r.path === '/api/v1/user/me/profile-picture' && r.method === 'PUT',
    )
    expect(upload?.method).toBe('PUT')
    expect(upload?.files?.picture?.type).toBe('image/png')
    expect(account.profilePicture).not.toBeNull()
    expect(form.success.value).toBe('Your profile picture has been updated.')
    expect(form.avatarSrc.value).toMatch(/^data:image\//)
    expect(form.hasChanges.value).toBe(false)
  })

  it('fetches the picture again after saving one, but not on every session refresh', async () => {
    const { form } = await signedIn()
    const pictureGets = () =>
      backend.requests.filter(
        (r) => r.path === '/api/v1/user/me/profile-picture' && r.method === 'GET',
      ).length
    const before = pictureGets()

    await refreshSession()
    expect(pictureGets()).toBe(before)

    form.selectAvatar(image('image/png'))
    await form.submit()
    expect(pictureGets()).toBe(before + 1)

    await refreshSession()
    expect(pictureGets()).toBe(before + 1)
  })

  it('shows the backend refusing a picture', async () => {
    const { form } = await signedIn()

    //passes the type check here but the backend reads the bytes and refuses it
    form.selectAvatar(image('image/png'))
    const handle = backend.handle.bind(backend)
    vi.spyOn(backend, 'handle').mockImplementation((request) =>
      request.path === '/api/v1/user/me/profile-picture'
        ? { status: 400, body: { detail: 'Profile picture must be a PNG or JPEG image' } }
        : handle(request),
    )
    await form.submit()

    expect(form.error.value).toBe(
      'Please choose a PNG or JPEG image, no larger than 4096 pixels across.',
    )
    expect(form.success.value).toBe('')
  })

  it('cancel throws away a picked picture', async () => {
    const { form } = await signedIn()

    form.selectAvatar(image())
    form.reset()

    expect(form.hasChanges.value).toBe(false)
    expect(form.avatarSrc.value).toBe('')
  })
})
