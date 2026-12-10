import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { flushPromises, type VueWrapper } from '@vue/test-utils'
import { clearSession, refreshSession } from '@/auth'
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
  return account.profileId!
}

const buttonByText = (text: string) =>
  wrapper!.findAll('button').find((b) => b.text().trim() === text)!

//makes one backend path fail, for checking how the page copes
const failOn = (path: string) => {
  const handle = backend.handle.bind(backend)
  vi.spyOn(backend, 'handle').mockImplementation((request) =>
    request.path === path ? { status: 500, body: { message: 'Down' } } : handle(request),
  )
}

describe('home page', () => {
  it('lists every public recipe, marking the viewer’s own', async () => {
    const me = await signIn()
    const someone = backend.addAccount({
      username: 'someone',
      profile: { firstName: 'Some', surname: 'One' },
    })
    backend.addRecipe(me, { title: 'Mine' })
    backend.addRecipe(someone.profileId!, { title: 'Theirs' })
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
    failOn('/recipe/recipes')
    wrapper = await renderApp('/')
    expect(wrapper.find('[role="alert"]').exists()).toBe(true)
    expect(wrapper.text()).not.toContain('No recipes have been shared yet.')
  })

  it('sends signed out users to sign in when they like a recipe, then back', async () => {
    const owner = backend.addAccount({
      username: 'owner',
      profile: { firstName: 'O', surname: 'W' },
    })
    backend.addRecipe(owner.profileId!, { title: 'Toast' })
    wrapper = await renderApp('/')

    await wrapper.find('button[aria-label="Like"]').trigger('click')
    await flushPromises()

    expect(router.currentRoute.value.name).toBe('guest.auth')
    expect(router.currentRoute.value.query.redirect).toBe('/')
  })

  it('saves a like for a signed in user', async () => {
    const me = await signIn()
    backend.addReactionType('Like')
    backend.addRecipe(me, { title: 'Toast' })
    wrapper = await renderApp('/')

    await wrapper.find('button[aria-label="Like"]').trigger('click')
    await flushPromises()

    expect(backend.recipeReactions).toHaveLength(1)
    expect(wrapper.find('button[aria-label="Unlike"]').exists()).toBe(true)

    await wrapper.find('button[aria-label="Unlike"]').trigger('click')
    await flushPromises()
    expect(backend.recipeReactions).toHaveLength(0)
  })
})

describe('sign in and sign up', () => {
  it('signs in and goes home', async () => {
    backend.addAccount({ username: 'chef', profile: { firstName: 'Chef', surname: 'John' } })
    wrapper = await renderApp('/auth')

    await wrapper.find('input[placeholder="Your username"]').setValue('chef')
    await wrapper.find('input[placeholder="Enter your password"]').setValue('Password1')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(router.currentRoute.value.name).toBe('guest.home')
  })

  it('goes back to the page that sent them to sign in', async () => {
    backend.addAccount({ username: 'chef', profile: { firstName: 'Chef', surname: 'John' } })
    wrapper = await renderApp('/profile/recipes')
    expect(router.currentRoute.value.name).toBe('guest.auth')

    await wrapper.find('input[placeholder="Your username"]').setValue('chef')
    await wrapper.find('input[placeholder="Enter your password"]').setValue('Password1')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(router.currentRoute.value.name).toBe('user.recipes')
  })

  it('switches between the two forms with the tabs and the links under them', async () => {
    wrapper = await renderApp('/auth')
    expect(wrapper.text()).toContain('Welcome back')

    await buttonByText('Sign up').trigger('click')
    expect(wrapper.find('input[placeholder="Choose a username"]').exists()).toBe(true)

    await buttonByText('Sign in').trigger('click')
    expect(wrapper.text()).toContain('Welcome back')
  })

  it('creates an account once the policies are agreed to', async () => {
    wrapper = await renderApp('/auth')
    await buttonByText('Sign up').trigger('click')

    await wrapper.find('input[placeholder="Choose a username"]').setValue('newcook')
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

    expect(backend.accounts.map((a) => a.username)).toEqual(['newcook'])
    expect(router.currentRoute.value.name).not.toBe('guest.auth')
  })
})

describe('profile page', () => {
  it('saves a new name', async () => {
    await signIn()
    wrapper = await renderApp('/profile')
    const first = wrapper.find('input[placeholder="Your first name"]')
    expect((first.element as HTMLInputElement).value).toBe('Chef')

    await first.setValue('Head')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(wrapper.text()).toContain('Your profile has been updated.')
    expect(backend.profiles[0]!.first_name).toBe('Head')
  })

  it('cancel puts the saved name back', async () => {
    await signIn()
    wrapper = await renderApp('/profile')
    const first = wrapper.find('input[placeholder="Your first name"]')

    await first.setValue('Head')
    await buttonByText('Cancel').trigger('click')

    expect((first.element as HTMLInputElement).value).toBe('Chef')
  })

  it('rejects a profile picture of the wrong type', async () => {
    await signIn()
    wrapper = await renderApp('/profile')
    const input = wrapper.find('input[type="file"]')
    Object.defineProperty(input.element, 'files', {
      value: [new File(['x'], 'a.gif', { type: 'image/gif' })],
    })

    await input.trigger('change')

    expect(wrapper.text()).toContain('Please choose a JPG, PNG or WebP image.')
  })
})

describe('my recipes page', () => {
  it('lists the user’s recipes, private ones included', async () => {
    const me = await signIn()
    backend.addRecipe(me, { title: 'Public one' })
    backend.addRecipe(me, { title: 'Secret one', isPublic: false })
    wrapper = await renderApp('/profile/recipes')

    expect(wrapper.text()).toContain('Public one')
    expect(wrapper.text()).toContain('Secret one')
    const link = wrapper.findAll('a').find((a) => a.text().includes('Secret one'))!
    expect(link.attributes('href')).toMatch(/^\/recipes\/\d+/)
  })

  it('says when they have not written anything', async () => {
    await signIn()
    wrapper = await renderApp('/profile/recipes')
    expect(wrapper.findAll('a').some((a) => a.attributes('href') === '/recipes/new')).toBe(true)
  })

  it('shows an error when their recipes cannot be loaded', async () => {
    const me = await signIn()
    failOn(`/recipe/profiles/${me}/recipes`)
    failOn('/recipe/recipes')
    wrapper = await renderApp('/profile/recipes')
    expect(wrapper.find('[role="alert"]').exists()).toBe(true)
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
    backend.addRecipe(me, { title: 'Toast' })
    backend.addRecipe(me, { title: 'Jam' })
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
    failOn('/recipe/recipes')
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
  ])('shows %s', async (path, heading) => {
    wrapper = await renderApp(path)
    expect(wrapper.findAll('h1, h2').map((h) => h.text())).toContain(heading)
    expect(wrapper.findAll('h2').length).toBeGreaterThan(1)
  })
})
