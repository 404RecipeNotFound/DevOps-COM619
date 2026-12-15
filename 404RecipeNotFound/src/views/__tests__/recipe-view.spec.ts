import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { flushPromises, type VueWrapper } from '@vue/test-utils'
import { clearSession, refreshSession } from '@/auth'
import { addSignedInChef, useFakeBackend } from '@/testing/use-fake-backend'
import { renderApp, goTo, router } from '@/testing/render-app'
import type { FakeBackend } from '@/testing/fake-backend'
import { CONFIG } from '@/config/app'

describe('RecipeView', () => {
  let backend: FakeBackend
  let wrapper: VueWrapper | undefined
  let ownerUuid: string

  beforeEach(async () => {
    clearSession()
    backend = useFakeBackend()
    ownerUuid = backend.addAccount({
      username: 'owner',
      firstName: 'Recipe',
      surname: 'Owner',
    }).uuid
    //opening a recipe needs an account, so the tests read as someone other than the owner unless they say otherwise
    backend.addAccount({ username: 'reader', firstName: 'Recipe', surname: 'Reader' })
    await signInAs('reader')
    window.matchMedia = vi.fn<(query: string) => MediaQueryList>(
      () => ({ matches: false }) as MediaQueryList,
    )
    Element.prototype.scrollIntoView = vi.fn<(arg?: boolean | ScrollIntoViewOptions) => void>()
    //every test starts somewhere other than a recipe, so the first visit is a real navigation
    await router.push('/')
  })

  afterEach(async () => {
    vi.restoreAllMocks()
    //leave the page without the unsaved changes prompt getting in the way
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    wrapper?.unmount()
    wrapper = undefined
    await router.push('/')
    vi.unstubAllGlobals()
  })

  const signInAs = async (username: string) => {
    backend.signIn(username)
    await refreshSession()
  }

  const toast = () =>
    backend.addRecipe(ownerUuid, {
      title: 'Toast',
      description: 'Crunchy bread',
      preparationTime: 5,
      timeToCook: 3,
      steps: ['Slice the bread', 'Toast it'],
      ingredients: [
        { name: 'All-Purpose Flour', measurement: '2 slices' },
        { name: 'Unsalted Butter', measurement: '1 knob' },
      ],
    })

  describe('reading a recipe', () => {
    it('sends guests to sign in, and back to the recipe afterwards', async () => {
      const recipe = toast()
      clearSession()
      await goTo(`/recipes/${recipe.uuid}`)

      expect(router.currentRoute.value.name).toBe('guest.auth')
      expect(router.currentRoute.value.query.redirect).toBe(`/recipes/${recipe.uuid}`)
    })

    it('shows the recipe, its times and its steps', async () => {
      const recipe = toast()
      wrapper = await renderApp(`/recipes/${recipe.uuid}`)

      expect(wrapper.text()).toContain('Toast')
      expect(wrapper.text()).toContain('Crunchy bread')
      expect(wrapper.text()).toContain('5 mins')
      expect(wrapper.text()).toContain('8 mins')
      expect(wrapper.text()).toContain('Slice the bread')
      expect(wrapper.text()).toContain('Toast it')
    })

    it('switches between the instructions, ingredients and gallery tabs', async () => {
      const recipe = toast()
      wrapper = await renderApp(`/recipes/${recipe.uuid}`)

      await goTo(`/recipes/${recipe.uuid}?section=ingrediants`)
      expect(wrapper.text()).toContain('Unsalted Butter')
      expect(wrapper.text()).toContain('1 knob')
      expect(wrapper.text()).not.toContain('Slice the bread')

      await goTo(`/recipes/${recipe.uuid}?section=gallery`)
      expect(wrapper.text()).toContain('See how this recipe turned out.')

      await goTo(`/recipes/${recipe.uuid}?section=nonsense`)
      expect(wrapper.text()).toContain('No data available')
    })

    it('uses the first gallery photo as the hero, and has no hero picture without one', async () => {
      const recipe = toast()
      wrapper = await renderApp(`/recipes/${recipe.uuid}`)
      expect(wrapper.find('img[alt="Toast"]').exists()).toBe(false)
      expect(wrapper.find('img[alt="Food hero"]').exists()).toBe(false)
      wrapper.unmount()

      backend.addPhoto(recipe.uuid, 'Zmlyc3Q=')
      backend.addPhoto(recipe.uuid, 'c2Vjb25k')
      wrapper = await renderApp(`/recipes/${recipe.uuid}?section=instructions`)
      expect(wrapper.find('img[alt="Toast"]').attributes('src')).toBe(
        'data:image/png;base64,Zmlyc3Q=',
      )
    })

    it('likes and favourites the recipe from the hero', async () => {
      const recipe = toast()
      backend.addReaction(recipe.uuid, ownerUuid, 'like')
      wrapper = await renderApp(`/recipes/${recipe.uuid}`)
      await flushPromises()

      const like = wrapper.get('button[aria-label="Like"]')
      expect(like.text()).toContain('1')
      await like.trigger('click')
      await flushPromises()
      expect(wrapper.get('button[aria-label="Unlike"]').text()).toContain('2')

      await wrapper.get('button[aria-label="Add to favourites"]').trigger('click')
      await flushPromises()
      expect(backend.reactions.map((r) => r.kind).sort()).toEqual(['favourite', 'like', 'like'])
    })

    it('has no like or favourite on a draft', async () => {
      const recipe = backend.addRecipe(ownerUuid, { title: 'Draft', isDraft: true })
      await signInAs('owner')
      wrapper = await renderApp(`/recipes/${recipe.uuid}`)
      await flushPromises()
      expect(wrapper.find('button[aria-label="Like"]').exists()).toBe(false)
    })

    it('says when there are no steps or ingredients yet', async () => {
      const recipe = backend.addRecipe(ownerUuid, { title: 'Empty' })
      wrapper = await renderApp(`/recipes/${recipe.uuid}`)
      expect(wrapper.text()).toContain('No steps have been added yet.')

      await goTo(`/recipes/${recipe.uuid}?section=ingrediants`)
      expect(wrapper.text()).toContain('No ingredients have been added yet.')
    })

    it('shows an error for a recipe that does not exist', async () => {
      wrapper = await renderApp('/recipes/999')

      expect(wrapper.find('[role="alert"]').text()).toBe('We could not find that recipe.')
      expect(wrapper.find('article').exists()).toBe(false)
    })

    it('lets someone else report the recipe, but not edit it', async () => {
      const recipe = toast()
      wrapper = await renderApp(`/recipes/${recipe.uuid}`)

      //the flag opens a note with the address, like the comment section's banner
      await wrapper.find('button[aria-label="Report recipe"]').trigger('click')
      const report = wrapper.find('#report-recipe a')
      expect(report.text()).toBe(CONFIG.contactEmail)
      expect(report.attributes('href')).toContain('mailto:')
      expect(decodeURIComponent(report.attributes('href')!)).toContain('Toast')
      expect(wrapper.find('a[aria-label="Edit recipe"]').exists()).toBe(false)
    })

    it('lets the owner edit the recipe, but not report it', async () => {
      const recipe = toast()
      await signInAs('owner')
      wrapper = await renderApp(`/recipes/${recipe.uuid}`)

      expect(wrapper.find('a[aria-label="Edit recipe"]').attributes('href')).toBe(
        `/recipes/${recipe.uuid}/edit?section=instructions`,
      )
      expect(wrapper.find('[aria-label="Report recipe"]').exists()).toBe(false)
    })
  })

  describe('comments', () => {
    it('stay closed until the button at the end of the recipe opens them', async () => {
      const recipe = toast()
      wrapper = await renderApp(`/recipes/${recipe.uuid}`)
      expect(wrapper.find('#comments').exists()).toBe(false)

      const show = wrapper.findAll('button').find((b) => b.text() === 'Show comments')!
      await show.trigger('click')
      await flushPromises()

      expect(wrapper.find('#comments').isVisible()).toBe(true)
      expect(wrapper.findAll('button').some((b) => b.text() === 'Show comments')).toBe(false)
    })

    it('open and close from the icon on the hero', async () => {
      const recipe = toast()
      wrapper = await renderApp(`/recipes/${recipe.uuid}`)
      const icon = () => wrapper!.find('button[aria-label="Comments"]')

      await icon().trigger('click')
      await flushPromises()
      expect(icon().attributes('aria-expanded')).toBe('true')
      expect(Element.prototype.scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth' })

      await icon().trigger('click')
      await flushPromises()
      expect(icon().attributes('aria-expanded')).toBe('false')
      expect(wrapper.find('#comments').isVisible()).toBe(false)
    })

    it('do not animate the scroll for people who prefer less motion', async () => {
      window.matchMedia = vi.fn<(query: string) => MediaQueryList>(
        () => ({ matches: true }) as MediaQueryList,
      )
      const recipe = toast()
      wrapper = await renderApp(`/recipes/${recipe.uuid}`)

      await wrapper.find('button[aria-label="Comments"]').trigger('click')
      await flushPromises()

      expect(Element.prototype.scrollIntoView).toHaveBeenCalledWith({ behavior: 'auto' })
    })

    it('open straight away from a link to #comments, and closing drops the hash', async () => {
      const recipe = toast()
      wrapper = await renderApp(`/recipes/${recipe.uuid}#comments`)

      expect(wrapper.find('#comments').isVisible()).toBe(true)

      await wrapper.find('button[aria-label="Comments"]').trigger('click')
      await flushPromises()
      expect(router.currentRoute.value.hash).toBe('')
    })
  })

  describe('editing', () => {
    it('sends anyone but the owner back to the recipe', async () => {
      const recipe = toast()
      addSignedInChef(backend)
      await refreshSession()
      wrapper = await renderApp(`/recipes/${recipe.uuid}/edit`)

      expect(router.currentRoute.value.name).toBe('guest.recipe')
      expect(wrapper.find('form').exists()).toBe(false)
    })

    it('saves the owner’s changes and goes back to the recipe', async () => {
      const recipe = toast()
      await signInAs('owner')
      wrapper = await renderApp(`/recipes/${recipe.uuid}/edit`)

      const title = wrapper.find('input[placeholder="e.g. Banana bread"]')
      expect((title.element as HTMLInputElement).value).toBe('Toast')
      await title.setValue('Better toast')
      expect(wrapper.text()).toContain('Better toast')

      await wrapper.find('form').trigger('submit')
      await flushPromises()

      expect(backend.recipes[0]!.title).toBe('Better toast')
      expect(router.currentRoute.value.name).toBe('guest.recipe')
      expect(wrapper.text()).toContain('Better toast')
    })

    it('saves times typed into the number fields', async () => {
      const recipe = toast()
      await signInAs('owner')
      wrapper = await renderApp(`/recipes/${recipe.uuid}/edit`)

      //the number inputs hand v-model a number, not a string
      const [portions, prep, cook] = wrapper.findAll('input[type="number"]')
      await portions!.setValue('6')
      await prep!.setValue('12')
      await cook!.setValue('20')
      expect(wrapper.text()).toContain('32 mins')
      await wrapper.find('form').trigger('submit')
      await flushPromises()

      expect(backend.recipes[0]).toMatchObject({ portion: 6, preparationTime: 12, timeToCook: 20 })
      expect(router.currentRoute.value.name).toBe('guest.recipe')
    })

    it('rejects times that are not whole minutes', async () => {
      const recipe = toast()
      await signInAs('owner')
      wrapper = await renderApp(`/recipes/${recipe.uuid}/edit`)

      await wrapper.findAll('input[type="number"]')[1]!.setValue('1.5')
      await wrapper.find('form').trigger('submit')
      await flushPromises()

      expect(wrapper.text()).toContain('Prep and cook times must be whole numbers of minutes.')
    })

    it('shows what is wrong instead of saving', async () => {
      const recipe = toast()
      await signInAs('owner')
      wrapper = await renderApp(`/recipes/${recipe.uuid}/edit`)

      await wrapper.find('input[placeholder="e.g. Banana bread"]').setValue('')
      await wrapper.find('form').trigger('submit')
      await flushPromises()

      expect(wrapper.text()).toContain('Please give your recipe a title.')
      expect(router.currentRoute.value.name).toBe('auth.recipe.edit')
    })

    it('shows the editors for each section', async () => {
      const recipe = toast()
      await signInAs('owner')
      wrapper = await renderApp(`/recipes/${recipe.uuid}/edit`)
      expect(wrapper.text()).toContain('Add, reorder or remove the steps of your recipe.')

      await goTo(`/recipes/${recipe.uuid}/edit?section=ingrediants`)
      expect(wrapper.text()).toContain('Add, reorder or remove the ingredients your recipe needs.')

      await goTo(`/recipes/${recipe.uuid}/edit?section=gallery`)
      expect(wrapper.text()).toContain('Add, reorder, caption or remove photos of your recipe.')
    })

    it('asks before leaving with unsaved changes, and stays if they say no', async () => {
      const recipe = toast()
      await signInAs('owner')
      wrapper = await renderApp(`/recipes/${recipe.uuid}/edit`)
      await wrapper.find('input[placeholder="e.g. Banana bread"]').setValue('Changed')
      const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)

      await goTo('/')

      expect(confirm).toHaveBeenCalled()
      expect(router.currentRoute.value.name).toBe('auth.recipe.edit')
    })

    it('warns before the tab is closed with unsaved changes', async () => {
      const recipe = toast()
      await signInAs('owner')
      wrapper = await renderApp(`/recipes/${recipe.uuid}/edit`)

      const unchanged = new Event('beforeunload', { cancelable: true })
      window.dispatchEvent(unchanged)
      expect(unchanged.defaultPrevented).toBe(false)

      await wrapper.find('input[placeholder="e.g. Banana bread"]').setValue('Changed')
      const changed = new Event('beforeunload', { cancelable: true })
      window.dispatchEvent(changed)
      expect(changed.defaultPrevented).toBe(true)
    })

    it('cancel opened directly goes to the recipe page', async () => {
      const recipe = toast()
      await signInAs('owner')
      wrapper = await renderApp(`/recipes/${recipe.uuid}/edit`)
      //opened straight from a link, so there's nothing to go back to
      vi.spyOn(router.options.history, 'state', 'get').mockReturnValue({ back: null } as never)

      await wrapper
        .findAll('button')
        .find((b) => b.text() === 'Cancel')!
        .trigger('click')
      await flushPromises()

      expect(router.currentRoute.value.name).toBe('guest.recipe')
    })

    it('cancel goes back to the page that opened the editor', async () => {
      const recipe = toast()
      await signInAs('owner')
      wrapper = await renderApp(`/recipes/${recipe.uuid}`)
      await goTo(`/recipes/${recipe.uuid}/edit`)
      const back = vi.spyOn(router, 'back').mockImplementation(() => {})

      await wrapper
        .findAll('button')
        .find((b) => b.text() === 'Cancel')!
        .trigger('click')

      expect(back).toHaveBeenCalled()
    })

    describe('deleting', () => {
      const buttonByText = (text: string) =>
        wrapper!.findAll('button').find((b) => b.text().trim() === text)!
      const modal = () => wrapper!.find('[role="alertdialog"]')

      it('asks first, and keeps the recipe and the editor if they back out', async () => {
        const recipe = toast()
        await signInAs('owner')
        wrapper = await renderApp(`/recipes/${recipe.uuid}/edit`)

        await wrapper.find('button[aria-label="Delete recipe"]').trigger('click')
        await flushPromises()
        expect(modal().text()).toContain('Toast')

        await buttonByText('Keep it').trigger('click')
        await flushPromises()

        expect(modal().exists()).toBe(false)
        expect(backend.recipes).toHaveLength(1)
        expect(router.currentRoute.value.name).toBe('auth.recipe.edit')
      })

      it('deletes it once confirmed, unsaved changes and all, and goes to My recipes', async () => {
        const recipe = toast()
        await signInAs('owner')
        wrapper = await renderApp(`/recipes/${recipe.uuid}/edit`)
        await wrapper.find('input[placeholder="e.g. Banana bread"]').setValue('Changed')
        const confirm = vi.spyOn(window, 'confirm')

        await wrapper.find('button[aria-label="Delete recipe"]').trigger('click')
        await flushPromises()
        await buttonByText('Delete recipe').trigger('click')
        await flushPromises()

        expect(backend.recipes).toHaveLength(0)
        expect(backend.steps).toHaveLength(0)
        //the changes went with the recipe, so there's nothing to ask about
        expect(confirm).not.toHaveBeenCalled()
        expect(router.currentRoute.value.name).toBe('user.recipes')
        expect(wrapper.text()).toContain('"Toast" has been deleted.')
      })

      it('is not offered for a new recipe that has never been saved', async () => {
        await signInAs('owner')
        wrapper = await renderApp('/recipes/new')

        expect(wrapper.find('button[aria-label="Delete recipe"]').exists()).toBe(false)
      })
    })
  })

  describe('a new recipe', () => {
    it('saves as a draft and moves to its own page', async () => {
      await signInAs('owner')
      wrapper = await renderApp('/recipes/new')
      expect(wrapper.text()).toContain('New recipe')

      await wrapper.find('input[placeholder="e.g. Banana bread"]').setValue('Pancakes')
      //Save draft is the form's submit button
      expect(
        wrapper
          .findAll('button')
          .find((b) => b.text() === 'Save draft')!
          .attributes('type'),
      ).toBe('submit')
      await wrapper.find('form').trigger('submit')
      await flushPromises()

      expect(backend.recipes.map((r) => r.title)).toEqual(['Pancakes'])
      const id = backend.recipes[0]!.uuid
      expect(router.currentRoute.value.params.recipeId).toBe(id)
      //still a draft, so no comments
      expect(wrapper.find('button[aria-label="Comments"]').exists()).toBe(false)
    })

    it('will not publish without ingredients and steps', async () => {
      await signInAs('owner')
      wrapper = await renderApp('/recipes/new')
      await wrapper.find('input[placeholder="e.g. Banana bread"]').setValue('Pancakes')

      await wrapper
        .findAll('button')
        .find((b) => b.text() === 'Publish')!
        .trigger('click')
      await flushPromises()

      expect(wrapper.text()).toContain('Add at least one ingredient before publishing.')
      expect(backend.recipes).toHaveLength(0)
    })

    it('cancel with nowhere to go back to goes to My recipes', async () => {
      await signInAs('owner')
      wrapper = await renderApp('/recipes/new')
      vi.spyOn(router.options.history, 'state', 'get').mockReturnValue({ back: null } as never)

      await wrapper
        .findAll('button')
        .find((b) => b.text() === 'Cancel')!
        .trigger('click')
      await flushPromises()

      expect(router.currentRoute.value.name).toBe('user.recipes')
    })
  })
})
