import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { flushPromises, type VueWrapper } from '@vue/test-utils'
import { clearSession, isLoggedIn, refreshSession } from '@/auth'
import { addSignedInChef, useFakeBackend } from '@/testing/use-fake-backend'
import { renderApp, goTo, router } from '@/testing/render-app'
import type { FakeBackend } from '@/testing/fake-backend'

//page level tests, each mounting the whole app on the real router with the fake backend behind it
let backend: FakeBackend
let wrapper: VueWrapper | undefined

beforeEach(async () => {
  clearSession()
  backend = useFakeBackend()
  await router.push('/')
})

afterEach(async () => {
  vi.restoreAllMocks()
  wrapper?.unmount()
  wrapper = undefined
  await router.push('/')
  vi.unstubAllGlobals()
})

const signIn = async () => {
  const account = addSignedInChef(backend)
  await refreshSession()
  return account.uuid
}

const buttonByText = (text: string) =>
  wrapper!.findAll('button').find((b) => b.text().trim() === text)!

//makes one backend path fail (whatever its query string), for checking how the page copes
const failOn = (path: string) => {
  const handle = backend.handle.bind(backend)
  vi.spyOn(backend, 'handle').mockImplementation((request) =>
    request.path.split('?')[0] === path
      ? { status: 500, body: { detail: 'Down' } }
      : handle(request),
  )
}

describe('home page', () => {
  it('lists every public recipe, marking the viewer’s own', async () => {
    const me = await signIn()
    const someone = backend.addAccount({
      username: 'someone',
      firstName: 'Some',
      surname: 'One',
    })
    backend.addRecipe(me, { title: 'Mine' })
    backend.addRecipe(someone.uuid, { title: 'Theirs' })
    wrapper = await renderApp('/')

    const tiles = wrapper.findAll('li')
    const mine = tiles.find((t) => t.text().includes('Mine'))!
    const theirs = tiles.find((t) => t.text().includes('Theirs'))!
    expect(mine.text()).toContain('Your recipe')
    expect(theirs.text()).not.toContain('Your recipe')
  })

  it('says when nothing has been shared yet', async () => {
    wrapper = await renderApp('/')
    expect(wrapper.text()).toContain('No recipes have been shared yet.')
  })

  it('shows an error when the recipes cannot be loaded', async () => {
    failOn('/api/v1/guest/tiles')
    wrapper = await renderApp('/')
    expect(wrapper.find('[role="alert"]').exists()).toBe(true)
    expect(wrapper.text()).not.toContain('No recipes have been shared yet.')
  })

  it('shows guests the feed with its photo and counts, but no comment count', async () => {
    const owner = backend.addAccount({ username: 'owner' })
    const fan = backend.addAccount({ username: 'fan' })
    const toast = backend.addRecipe(owner.uuid, { title: 'Toast' })
    backend.addRecipe(owner.uuid, { title: 'Draft', isDraft: true })
    backend.addRecipe(owner.uuid, { title: 'Private', isPublic: false })
    backend.addPhoto(toast.uuid, 'iVBORw0KGgo=')
    backend.addReaction(toast.uuid, fan.uuid, 'like')
    backend.addReaction(toast.uuid, owner.uuid, 'like')
    backend.addReaction(toast.uuid, fan.uuid, 'favourite')
    backend.addComment(toast.uuid, fan.uuid, 'Yum')
    wrapper = await renderApp('/')

    const tiles = wrapper.findAll('article')
    expect(tiles).toHaveLength(1)
    expect(tiles[0]!.find('img').attributes('src')).toBe('data:image/png;base64,iVBORw0KGgo=')
    expect(tiles[0]!.find('button[aria-label="Like"]').text()).toBe('2')
    expect(tiles[0]!.find('button[aria-label="Add to favourites"]').text()).toBe('1')
    expect(tiles[0]!.find('a[aria-label="Comments on Toast"]').text()).toBe('')
    //the feed is public, so no token is sent for it
    const feed = backend.requests.find((r) => r.path.startsWith('/api/v1/guest/tiles'))!
    expect(Object.keys(feed.headers ?? {}).map((h) => h.toLowerCase())).not.toContain(
      'authorization',
    )
  })

  it('shows a signed in user what they have liked, and the comment counts', async () => {
    const me = await signIn()
    const owner = backend.addAccount({ username: 'owner' })
    const toast = backend.addRecipe(owner.uuid, { title: 'Toast' })
    backend.addReaction(toast.uuid, me, 'like')
    backend.addReaction(toast.uuid, me, 'favourite')
    const first = backend.addComment(toast.uuid, owner.uuid, 'Yum')
    backend.addComment(toast.uuid, me, 'Agreed', { parentUuid: first.uuid })
    wrapper = await renderApp('/')

    expect(wrapper.find('button[aria-label="Unlike"]').text()).toBe('1')
    expect(wrapper.find('button[aria-label="Remove from favourites"]').text()).toBe('1')
    expect(wrapper.find('a[aria-label="Comments on Toast"]').text()).toBe('2')
  })

  it('sends signed out users to sign in when they like a recipe, then back', async () => {
    const owner = backend.addAccount({
      username: 'owner',
      firstName: 'O',
      surname: 'W',
    })
    backend.addRecipe(owner.uuid, { title: 'Toast' })
    wrapper = await renderApp('/')

    await wrapper.find('button[aria-label="Like"]').trigger('click')
    await flushPromises()

    expect(router.currentRoute.value.name).toBe('guest.auth')
    expect(router.currentRoute.value.query.redirect).toBe('/')
  })

  it('saves a like and a favourite for a signed in user', async () => {
    const me = await signIn()
    backend.addRecipe(me, { title: 'Toast' })
    wrapper = await renderApp('/')

    await wrapper.find('button[aria-label="Like"]').trigger('click')
    await flushPromises()
    expect(backend.reactions).toMatchObject([{ userUuid: me, kind: 'like' }])
    expect(wrapper.find('button[aria-label="Unlike"]').exists()).toBe(true)

    await wrapper.find('button[aria-label="Add to favourites"]').trigger('click')
    await flushPromises()
    expect(backend.reactions.map((r) => r.kind)).toEqual(['like', 'favourite'])

    await wrapper.find('button[aria-label="Unlike"]').trigger('click')
    await wrapper.find('button[aria-label="Remove from favourites"]').trigger('click')
    await flushPromises()
    expect(backend.reactions).toHaveLength(0)
  })
})

describe('sign in and sign up', () => {
  it('signs in and goes home', async () => {
    backend.addAccount({ username: 'chef', firstName: 'Chef', surname: 'John' })
    wrapper = await renderApp('/auth')

    await wrapper.find('input[placeholder="you@example.com"]').setValue('chef@example.com')
    await wrapper.find('input[placeholder="Enter your password"]').setValue('Password1')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(router.currentRoute.value.name).toBe('guest.home')
  })

  it('goes back to the page that sent them to sign in', async () => {
    backend.addAccount({ username: 'chef', firstName: 'Chef', surname: 'John' })
    wrapper = await renderApp('/profile/recipes')
    expect(router.currentRoute.value.name).toBe('guest.auth')

    await wrapper.find('input[placeholder="you@example.com"]').setValue('chef@example.com')
    await wrapper.find('input[placeholder="Enter your password"]').setValue('Password1')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(router.currentRoute.value.name).toBe('user.recipes')
  })

  it('switches between the two forms with the tabs and the links under them', async () => {
    wrapper = await renderApp('/auth')
    expect(wrapper.text()).toContain('Welcome back')

    await buttonByText('Sign up').trigger('click')
    expect(wrapper.find('input[placeholder="Re-enter your password"]').exists()).toBe(true)

    await buttonByText('Sign in').trigger('click')
    expect(wrapper.text()).toContain('Welcome back')
  })

  it('creates an account once the policies are agreed to', async () => {
    wrapper = await renderApp('/auth')
    await buttonByText('Sign up').trigger('click')

    await wrapper.find('input[placeholder="you@example.com"]').setValue('new@example.com')
    await wrapper.find('input[placeholder="Create a password"]').setValue('Password1')
    await wrapper.find('input[placeholder="Re-enter your password"]').setValue('Password1')

    await wrapper.find('form').trigger('submit')
    await flushPromises()
    expect(wrapper.find('[role="alert"]').exists()).toBe(true)
    expect(backend.accounts).toHaveLength(0)

    await wrapper.find('input[type="checkbox"]').setValue(true)
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(backend.accounts.map((a) => a.email)).toEqual(['new@example.com'])
    expect(router.currentRoute.value.name).not.toBe('guest.auth')
  })
})

describe('profile page', () => {
  it('changes the name', async () => {
    const me = await signIn()
    wrapper = await renderApp('/profile')
    const [first, last] = wrapper.findAll('input[type="text"]')
    expect((first!.element as HTMLInputElement).value).toBe('Chef')
    expect((last!.element as HTMLInputElement).value).toBe('John')

    await first!.setValue('Sam')
    await last!.setValue('Taylor')
    await wrapper.find('form').trigger('submit')
    await vi.waitFor(() => expect(wrapper!.text()).toContain('Your name has been updated.'))

    expect(backend.accounts.find((a) => a.uuid === me)).toMatchObject({
      firstName: 'Sam',
      surname: 'Taylor',
    })
    expect(wrapper.text()).toContain('Sam Taylor')
  })

  it('needs both names before saving', async () => {
    await signIn()
    wrapper = await renderApp('/profile')

    await wrapper.findAll('input[type="text"]')[1]!.setValue('  ')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(wrapper.find('[role="alert"]').text()).toBe(
      'Please enter both your first name and surname.',
    )
    expect(backend.requests.some((r) => r.path === '/api/v1/account/profile')).toBe(false)
  })

  it('saves a new profile picture', async () => {
    const account = addSignedInChef(backend, 'cook')
    await refreshSession()
    wrapper = await renderApp('/profile')
    const input = wrapper.find('input[type="file"]')
    Object.defineProperty(input.element, 'files', {
      value: [new File(['x'], 'a.png', { type: 'image/png' })],
    })
    URL.createObjectURL = vi.fn<(obj: Blob) => string>(() => 'blob:preview')
    URL.revokeObjectURL = vi.fn<(url: string) => void>()

    await input.trigger('change')
    await wrapper.find('form').trigger('submit')
    await vi.waitFor(() =>
      expect(wrapper!.text()).toContain('Your profile picture has been updated.'),
    )

    expect(account.profilePicture).not.toBeNull()
  })

  it('rejects a profile picture of the wrong type', async () => {
    await signIn()
    wrapper = await renderApp('/profile')
    const input = wrapper.find('input[type="file"]')
    Object.defineProperty(input.element, 'files', {
      value: [new File(['x'], 'a.gif', { type: 'image/gif' })],
    })

    await input.trigger('change')

    expect(wrapper.text()).toContain('Please choose a JPG or PNG image.')
  })

  describe('deleting the account', () => {
    const modal = () => wrapper!.find('[role="alertdialog"]')
    const askToDelete = async () => {
      await buttonByText('Delete account').trigger('click')
      await flushPromises()
    }

    it('warns that it is permanent, and keeps the account if they back out', async () => {
      const me = await signIn()
      wrapper = await renderApp('/profile')

      await askToDelete()
      expect(modal().text()).toContain('Delete your account?')
      expect(modal().text()).toContain('permanent')

      await buttonByText('Keep my account').trigger('click')
      await flushPromises()

      expect(modal().exists()).toBe(false)
      expect(backend.accounts.map((a) => a.uuid)).toContain(me)
      expect(router.currentRoute.value.name).toBe('user.profile')
    })

    it('deletes it once confirmed and returns them to the home page as a guest', async () => {
      const me = await signIn()
      backend.addRecipe(me, { title: 'Toast' })
      wrapper = await renderApp('/profile')

      await askToDelete()
      await buttonByText('Delete my account').trigger('click')
      await flushPromises()

      expect(backend.accounts.map((a) => a.uuid)).not.toContain(me)
      expect(backend.recipes).toHaveLength(0)
      expect(router.currentRoute.value.name).toBe('guest.home')
      expect(isLoggedIn.value).toBe(false)
    })

    it('stays open with the error, still signed in, when deleting fails', async () => {
      const me = await signIn()
      wrapper = await renderApp('/profile')
      failOn('/api/v1/account/profile')

      await askToDelete()
      await buttonByText('Delete my account').trigger('click')
      await flushPromises()

      expect(modal().find('[role="alert"]').text()).toBe(
        'Your account could not be deleted, please try again.',
      )
      expect(backend.accounts.map((a) => a.uuid)).toContain(me)
      expect(isLoggedIn.value).toBe(true)
      expect(router.currentRoute.value.name).toBe('user.profile')
    })
  })
})

describe('my recipes page', () => {
  it('lists the user’s recipes, drafts and private ones included', async () => {
    const me = await signIn()
    backend.addRecipe(me, { title: 'Public one' })
    backend.addRecipe(me, { title: 'Secret one', isPublic: false })
    backend.addRecipe(me, { title: 'Half done', isDraft: true })
    backend.addRecipe(backend.addAccount({ username: 'other' }).uuid, { title: 'Not mine' })
    wrapper = await renderApp('/profile/recipes')

    expect(wrapper.text()).toContain('Public one')
    expect(wrapper.text()).toContain('Secret one')
    expect(wrapper.text()).toContain('Half done')
    expect(wrapper.text()).not.toContain('Not mine')
    const link = wrapper.findAll('a').find((a) => a.text().includes('Secret one'))!
    expect(link.attributes('href')).toMatch(/^\/recipes\/[0-9a-f-]{36}$/)
  })

  it('says when they have not written anything', async () => {
    await signIn()
    wrapper = await renderApp('/profile/recipes')
    expect(wrapper.findAll('a').some((a) => a.attributes('href') === '/recipes/new')).toBe(true)
  })

  it('shows an error when their recipes cannot be loaded', async () => {
    await signIn()
    failOn('/api/v1/recipe/me')
    wrapper = await renderApp('/profile/recipes')
    expect(wrapper.find('[role="alert"]').exists()).toBe(true)
  })

  describe('deleting a recipe', () => {
    const modal = () => wrapper!.find('[role="alertdialog"]')
    const askToDelete = async (title: string) => {
      await wrapper!.find(`button[aria-label="Delete ${title}"]`).trigger('click')
      await flushPromises()
    }

    it('asks first, and keeps the recipe if they back out', async () => {
      const me = await signIn()
      backend.addRecipe(me, { title: 'Toast' })
      wrapper = await renderApp('/profile/recipes')

      await askToDelete('Toast')
      expect(modal().text()).toContain('Delete this recipe?')
      expect(modal().text()).toContain('Toast')

      await buttonByText('Keep it').trigger('click')
      await flushPromises()

      expect(modal().exists()).toBe(false)
      expect(backend.recipes).toHaveLength(1)
      expect(wrapper.text()).toContain('Toast')
    })

    it('deletes it once confirmed and takes it off the list', async () => {
      const me = await signIn()
      backend.addRecipe(me, { title: 'Toast' })
      backend.addRecipe(me, { title: 'Jam' })
      wrapper = await renderApp('/profile/recipes')

      await askToDelete('Toast')
      await buttonByText('Delete recipe').trigger('click')
      await flushPromises()

      expect(modal().exists()).toBe(false)
      expect(backend.recipes.map((r) => r.title)).toEqual(['Jam'])
      expect(wrapper.find('button[aria-label="Delete Toast"]').exists()).toBe(false)
      expect(wrapper.text()).toContain('"Toast" has been deleted.')
    })

    it('stays open with the error when deleting fails', async () => {
      const me = await signIn()
      const recipe = backend.addRecipe(me, { title: 'Toast' })
      wrapper = await renderApp('/profile/recipes')
      failOn(`/api/v1/recipe/${recipe.uuid}`)

      await askToDelete('Toast')
      await buttonByText('Delete recipe').trigger('click')
      await flushPromises()

      expect(modal().find('[role="alert"]').exists()).toBe(true)
      expect(backend.recipes).toHaveLength(1)
    })
  })
})

describe('my stats page', () => {
  it('asks for a public recipe before there are any stats', async () => {
    await signIn()
    wrapper = await renderApp('/profile/stats')

    expect(wrapper.text()).toContain('Go to my recipes')
  })

  it('shows the totals, the most loved recipe, the chart and the top recipes', async () => {
    const me = await signIn()
    const toast = backend.addRecipe(me, { title: 'Toast' })
    backend.addRecipe(me, { title: 'Jam' })
    backend.addReaction(toast.uuid, backend.addAccount({ username: 'fan' }).uuid, 'like')
    wrapper = await renderApp('/profile/stats')

    expect(wrapper.text()).toContain('Your most loved recipe')
    expect(wrapper.find('ol[aria-label="Likes per day"]').findAll('li').length).toBeGreaterThan(1)
    //the table under the chart has a row for every day
    expect(wrapper.find('details table tbody').findAll('tr').length).toBeGreaterThan(1)
    expect(wrapper.text()).toContain('Toast')
    expect(wrapper.text()).toContain('Jam')
  })

  it('shows an error when the stats cannot be loaded', async () => {
    await signIn()
    failOn('/api/v1/recipe/me/stats')
    wrapper = await renderApp('/profile/stats')
    expect(wrapper.find('[role="alert"]').exists()).toBe(true)
  })
})

describe('error and policy pages', () => {
  it('shows not found for an unknown page, with only a way home on a first visit', async () => {
    //opened straight from a link, so there's nothing in this app to go back to
    vi.spyOn(router.options.history, 'state', 'get').mockReturnValue({ back: null } as never)
    wrapper = await renderApp('/no/such/page')
    expect(wrapper.text()).toContain('Recipe not found')
    expect(wrapper.findAll('button').some((b) => b.text().includes('Go back'))).toBe(false)
  })

  it('offers to go back when there is somewhere to go back to', async () => {
    wrapper = await renderApp('/')
    await goTo('/no/such/page')
    vi.spyOn(router.options.history, 'state', 'get').mockReturnValue({ back: '/' } as never)
    //the button is worked out when the page loads
    await goTo('/forbidden')
    expect(wrapper.text()).toContain('Forbidden')
    const back = vi.spyOn(router, 'back').mockImplementation(() => {})

    await wrapper
      .findAll('button')
      .find((b) => b.text().includes('Go back'))!
      .trigger('click')

    expect(back).toHaveBeenCalled()
  })

  it.each([
    ['/policies/privacy-policy', 'Privacy Policy'],
    ['/policies/terms-of-use', 'Terms of Use'],
  ])('shows %s from the backend, rendered from Markdown', async (path, heading) => {
    wrapper = await renderApp(path)
    //markdown-it is loaded with a dynamic import, which takes longer than flushPromises
    await vi.waitFor(() => expect(wrapper!.find('section h2').exists()).toBe(true))
    expect(wrapper.findAll('h1, h2').map((h) => h.text())).toContain(heading)
    expect(wrapper.find('section h2').text()).toMatch(/^1\. /)
    expect(backend.requests.map((r) => r.path)).toContain(`/api/v1${path}`)
  })

  it.each([
    ['/policies/illegal-content-risk-assessment', 'Illegal Content Risk Assessment'],
    ['/policies/childrens-access-assessment', "Children's Access Assessment"],
    ['/policies/childrens-risk-assessment', "Children's Risk Assessment"],
  ])('shows the %s assessment from the backend to signed out visitors', async (path, heading) => {
    wrapper = await renderApp(path)
    await vi.waitFor(() => expect(wrapper!.find('section h2').exists()).toBe(true))
    expect(router.currentRoute.value.path).toBe(path)
    expect(wrapper.findAll('h1, h2').map((h) => h.text())).toContain(heading)
    expect(backend.requests.map((r) => r.path)).toContain(`/api/v1${path}`)
  })

  it('lists the online safety assessments, each linking to its page', async () => {
    wrapper = await renderApp('/')
    await wrapper
      .find('nav[aria-label="Legal and policies"]')
      .findAll('a')
      .find((a) => a.text() === 'Online Safety')!
      .trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/policies/online-safety')

    const links = wrapper.find('section ul').findAll('a')
    expect(links.map((a) => a.text())).toEqual([
      'Illegal Content Risk Assessment',
      "Children's Access Assessment",
      "Children's Risk Assessment",
    ])
    expect(links.map((a) => a.attributes('href'))).toEqual([
      '/policies/illegal-content-risk-assessment',
      '/policies/childrens-access-assessment',
      '/policies/childrens-risk-assessment',
    ])
  })

  it('says when a policy has not been published yet, and never renders HTML from it', async () => {
    backend.policies['terms-of-use'] = ''
    backend.policies['privacy-policy'] =
      '# Privacy Policy\n\n<img src=x onerror=alert(1)> [x](javascript:alert(1))'

    wrapper = await renderApp('/policies/terms-of-use')
    await flushPromises()
    expect(wrapper.find('[role="alert"]').text()).toContain("hasn't been published yet")

    await goTo('/policies/privacy-policy')
    await vi.waitFor(() => expect(wrapper!.find('.markdown-content').exists()).toBe(true))
    expect(wrapper.find('img').exists()).toBe(false)
    expect(wrapper.find('a[href^="javascript"]').exists()).toBe(false)
    expect(wrapper.text()).toContain('<img src=x onerror=alert(1)>')
  })
})
