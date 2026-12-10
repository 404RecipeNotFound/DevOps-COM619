import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { flushPromises } from '@vue/test-utils'
import { useProfileForm, AVATAR_MAX_BYTES, NAME_MAX_LENGTH } from '@/composables/use-profile-form'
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
    addSignedInChef(backend)
    await refreshSession()
    const [form, app] = withSetup(useProfileForm)
    return { form, app }
  }

  it('fills in the signed in user and works out how to show them', async () => {
    const { form } = await signedIn()

    expect(form.firstName.value).toBe('Chef')
    expect(form.surname.value).toBe('John')
    expect(form.hasProfile.value).toBe(true)
    expect(form.displayName.value).toBe('Chef John')
    //the fake backend stamps the profile with today's date
    expect(form.memberSince.value).toMatch(/^[A-Z][a-z]+ \d{4}$/)
    expect(form.hasChanges.value).toBe(false)
  })

  it('falls back to the username, then ?, when there is no name', () => {
    setSession(testUser({ name: undefined, profileId: null }))
    const [form] = withSetup(useProfileForm)
    expect(form.displayName.value).toBe('chef')
    expect(form.hasProfile.value).toBe(false)
    expect(form.memberSince.value).toBe('')

    clearSession()
    expect(form.displayName.value).toBe('?')
  })

  it('counts a changed name, ignoring spaces around it, as a change', async () => {
    const { form } = await signedIn()

    form.firstName.value = '  Chef  '
    expect(form.hasChanges.value).toBe(false)

    form.firstName.value = 'Head chef'
    expect(form.hasChanges.value).toBe(true)
  })

  it('previews a picked picture and counts it as a change', async () => {
    const { form } = await signedIn()

    form.selectAvatar(image())

    expect(form.avatarSrc.value).toBe('blob:preview')
    expect(form.hasChanges.value).toBe(true)
    expect(form.error.value).toBe('')
  })

  it('does nothing when the picker is closed without a file', async () => {
    const { form } = await signedIn()

    form.selectAvatar(undefined)

    expect(form.hasChanges.value).toBe(false)
  })

  it('rejects pictures of the wrong type or over 2MB', async () => {
    const { form } = await signedIn()

    form.selectAvatar(image('image/gif'))
    expect(form.error.value).toBe('Please choose a JPG, PNG or WebP image.')

    form.selectAvatar(image('image/jpeg', AVATAR_MAX_BYTES + 1))
    expect(form.error.value).toBe('Please choose an image smaller than 2MB.')
    expect(form.hasChanges.value).toBe(false)
  })

  it('frees the old preview when a new picture replaces it, and on unmount', async () => {
    const { form, app } = await signedIn()

    form.selectAvatar(image())
    form.selectAvatar(image('image/webp'))
    expect(URL.revokeObjectURL).toHaveBeenCalledTimes(1)

    app.unmount()
    expect(URL.revokeObjectURL).toHaveBeenCalledTimes(2)
  })

  it('reset throws away unsaved changes and messages', async () => {
    const { form } = await signedIn()
    form.firstName.value = 'Changed'
    form.selectAvatar(image('image/gif'))

    form.reset()

    expect(form.firstName.value).toBe('Chef')
    expect(form.error.value).toBe('')
    expect(form.hasChanges.value).toBe(false)
  })

  it.each([
    ['first name', { firstName: ' ' }, 'Please enter your first name.'],
    ['surname', { surname: '' }, 'Please enter your surname.'],
    [
      'long name',
      { surname: 'x'.repeat(NAME_MAX_LENGTH + 1) },
      `Names must be ${NAME_MAX_LENGTH} characters or fewer.`,
    ],
  ])('will not save without a valid %s', async (_name, values, message) => {
    const { form } = await signedIn()
    if ('firstName' in values) form.firstName.value = values.firstName!
    if ('surname' in values) form.surname.value = values.surname!
    const requestsBefore = backend.requests.length

    await form.submit()

    expect(form.error.value).toBe(message)
    expect(backend.requests).toHaveLength(requestsBefore)
  })

  it('saves a new name and says the profile was updated', async () => {
    const { form } = await signedIn()
    form.firstName.value = '  Head  '

    await form.submit()
    await flushPromises()

    expect(form.success.value).toBe('Your profile has been updated.')
    expect(form.firstName.value).toBe('Head')
    expect(backend.profiles[0]!.first_name).toBe('Head')
    expect(form.loading.value).toBe(false)
  })

  it('creates the profile the first time and says so', async () => {
    backend.addAccount({ username: 'newbie' })
    backend.signIn('newbie')
    await refreshSession()
    const [form] = withSetup(useProfileForm)
    form.firstName.value = 'New'
    form.surname.value = 'Cook'

    await form.submit()

    expect(form.success.value).toBe('Your profile has been created.')
    expect(form.hasProfile.value).toBe(true)
  })

  it('sends the picked picture with the save, then clears the preview', async () => {
    const { form } = await signedIn()
    form.selectAvatar(new File(['hi'], 'a.png', { type: 'image/png' }))

    await form.submit()

    expect(form.success.value).toBe('Your profile has been updated.')
    expect(backend.profiles[0]!.profile_picture_thumbnail).toBe(btoa('hi'))
    expect(form.hasChanges.value).toBe(false)
  })

  it('shows the error when saving fails', async () => {
    const { form } = await signedIn()
    //signed out on the server, so the save is refused
    backend.signedIn = null
    form.firstName.value = 'Head'

    await form.submit()

    expect(form.error.value).toBe('You need to be signed in to do that.')
    expect(form.success.value).toBe('')
    expect(form.loading.value).toBe(false)
  })

  it('falls back to a general message when the failure is not an Error', async () => {
    const { form } = await signedIn()
    const { useAuthStore } = await import('@/stores/auth')
    vi.spyOn(useAuthStore(), 'updateProfile').mockRejectedValue('nope')
    form.firstName.value = 'Head'

    await form.submit()

    expect(form.error.value).toBe('Something went wrong, please try again.')
  })
})
