import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { ref } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { flushPromises } from '@vue/test-utils'
import { useMyRecipes } from '@/composables/use-my-recipes'
import { useRecipe } from '@/composables/use-recipe'
import { useRecipeForm, newIngredient } from '@/composables/use-recipe-form'
import { blankRecipe, getRecipe, type Recipe, type RecipeFilter } from '@/services/recipe-service'
import { signInAs, useFakeBackend } from '@/testing/use-fake-backend'
import type { FakeAccount, FakeBackend } from '@/testing/fake-backend'

describe('creating and publishing recipes', () => {
  let backend: FakeBackend
  let me: FakeAccount

  const newRecipe = () => ref<Recipe | null>(blankRecipe(me.uuid))
  const sugar = () => ({ ...newIngredient(), name: 'caster sugar', quantity: '50g' })

  const myRecipeIds = async (filter?: RecipeFilter) => {
    const { recipes } = useMyRecipes(filter)
    await flushPromises()
    return recipes.value.map((r) => r.id)
  }

  beforeEach(async () => {
    setActivePinia(createPinia())
    backend = useFakeBackend()
    me = backend.addAccount('chef')
    await signInAs(backend, me)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('opens a blank public draft for a new recipe without saving anything', async () => {
    const { recipe, isOwner, loading } = useRecipe('')
    await flushPromises()

    expect(recipe.value).toMatchObject({ id: '', ownerId: me.uuid, title: '', isDraft: true })
    expect(recipe.value?.isPublic).toBe(true)
    expect(isOwner.value).toBe(true)
    expect(loading.value).toBe(false)
    expect(backend.recipes).toHaveLength(0)
  })

  it('only creates a new recipe once it is saved, and keeps it as a draft', async () => {
    const recipe = newRecipe()
    const { draft, success, hasChanges, submit } = useRecipeForm(recipe)

    draft.value.title = 'Toast'
    expect(hasChanges.value).toBe(true)
    expect(backend.recipes).toHaveLength(0)

    expect(await submit()).toBe(true)
    expect(recipe.value).toMatchObject({ ownerId: me.uuid, title: 'Toast', isDraft: true })
    expect(success.value).toBe('Your draft has been saved.')
    expect(backend.recipes).toMatchObject([
      {
        uuid: recipe.value?.id,
        authorUuid: me.uuid,
        title: 'Toast',
        isDraft: true,
        isPublic: true,
      },
    ])
    expect(await myRecipeIds()).toEqual([recipe.value?.id])
  })

  it('publishes everything in the form, and it all comes back after a reload', async () => {
    const recipe = newRecipe()
    const { draft, submit } = useRecipeForm(recipe)

    draft.value.title = 'Buns'
    draft.value.prepMinutes = '2'
    draft.value.cookMinutes = '3'
    draft.value.yield = '12'
    draft.value.ingredients = [sugar()]
    draft.value.instructions = [{ id: 's1', title: 'Mix it', body: 'Mix the sugar in.' }]
    expect(await submit({ publish: true })).toBe(true)

    //step titles aren't stored, but still show until the page reloads
    expect(recipe.value?.instructions[0]?.title).toBe('Mix it')

    const reloaded = useRecipe(recipe.value!.id)
    await flushPromises()
    expect(reloaded.recipe.value).toMatchObject({
      title: 'Buns',
      yield: '12',
      prepMinutes: 2,
      cookMinutes: 3,
      isDraft: false,
      isPublic: true,
      ingredients: [{ name: 'Caster Sugar', quantity: '50g' }],
      instructions: [{ title: '', body: 'Mix the sugar in.' }],
    })
  })

  it('needs ingredients, steps and a yield before publishing, and saves nothing until then', async () => {
    const { draft, error, success, submit } = useRecipeForm(newRecipe())

    draft.value.title = 'Toast'
    expect(await submit({ publish: true })).toBe(false)
    expect(error.value).toBe('Add at least one ingredient before publishing.')
    draft.value.ingredients = [sugar()]
    expect(await submit({ publish: true })).toBe(false)
    expect(error.value).toBe('Add at least one step before publishing.')
    draft.value.instructions = [{ id: 's1', title: '', body: 'Toast the bread.' }]
    expect(await submit({ publish: true })).toBe(false)
    expect(error.value).toBe('Say how many your recipe makes before publishing.')
    expect(backend.recipes).toHaveLength(0)

    draft.value.yield = '1'
    expect(await submit({ publish: true })).toBe(true)
    expect(success.value).toBe('Your recipe has been published.')
    expect(backend.recipes).toHaveLength(1)
  })

  it('updates a saved recipe rather than creating another one', async () => {
    const recipe = newRecipe()
    const { draft, submit } = useRecipeForm(recipe)
    draft.value.title = 'Toast'
    await submit()
    const id = recipe.value?.id

    draft.value.title = 'Better toast'
    expect(await submit()).toBe(true)
    expect(recipe.value?.id).toBe(id)
    expect(backend.recipes).toMatchObject([{ title: 'Better toast' }])
  })

  it('keeps what was typed when only part of a new recipe is saved, then finishes the same one', async () => {
    const { draft, error, submit } = useRecipeForm(newRecipe())
    draft.value.title = 'Toast'
    draft.value.description = 'Bread, but better.'
    vi.stubGlobal('fetch', (path: string, init: RequestInit) =>
      init.method === 'PUT'
        ? Promise.reject(new TypeError('Failed to fetch'))
        : backend.fetch(path, init),
    )

    expect(await submit()).toBe(false)
    await flushPromises()
    expect(error.value).toContain('Only the title of your recipe was saved')
    expect(draft.value.description).toBe('Bread, but better.')

    vi.stubGlobal('fetch', backend.fetch)
    expect(await submit()).toBe(true)
    expect(backend.recipes).toMatchObject([{ title: 'Toast', description: 'Bread, but better.' }])
  })

  it('filters their recipes, most recently edited first', async () => {
    const someone = backend.addAccount('someone')
    const pie = backend.addRecipe(me, { title: 'Pie' })
    const draft = backend.addRecipe(me, { title: 'Draft', isDraft: true })
    const secret = backend.addRecipe(me, { title: 'Secret', isPublic: false })
    const theirs = backend.addRecipe(someone, { title: 'Theirs' })
    const hidden = backend.addRecipe(someone, { title: 'Now private', isPublic: false })
    backend.addRecipe(someone, { title: 'Not a favourite' })
    for (const recipe of [pie, theirs, hidden]) backend.addReaction(recipe, me, 'favourite')

    expect(await myRecipeIds()).toEqual([secret.uuid, draft.uuid, pie.uuid])
    expect(await myRecipeIds('drafts')).toEqual([draft.uuid])
    expect(await myRecipeIds('published')).toEqual([secret.uuid, pie.uuid])
    expect(await myRecipeIds('private')).toEqual([secret.uuid])
    expect(await myRecipeIds('favourites')).toEqual([theirs.uuid, pie.uuid])

    //editing one moves it to the top
    const recipe = ref<Recipe | null>(await getRecipe(pie.uuid))
    expect(await useRecipeForm(recipe).submit()).toBe(true)
    expect(await myRecipeIds()).toEqual([pie.uuid, secret.uuid, draft.uuid])
  })

  it('ignores a slow response for a filter that is no longer selected', async () => {
    const pie = backend.addRecipe(me, { title: 'Pie' })
    const draft = backend.addRecipe(me, { title: 'Draft', isDraft: true })
    let finishFirst = () => {}
    vi.stubGlobal('fetch', async (path: string, init: RequestInit) => {
      if (path.includes('isDraft=false')) {
        await new Promise<void>((resolve) => (finishFirst = resolve))
      }
      return backend.fetch(path, init)
    })
    const filter = ref<RecipeFilter>('published')
    const { recipes, loading } = useMyRecipes(filter)

    filter.value = 'drafts'
    await flushPromises()
    finishFirst()
    await flushPromises()

    expect(recipes.value.map((r) => r.id)).toEqual([draft.uuid])
    expect(recipes.value.map((r) => r.id)).not.toContain(pie.uuid)
    expect(loading.value).toBe(false)
  })

  it('says so when the list cannot be loaded', async () => {
    vi.stubGlobal('fetch', async () => new Response(null, { status: 404 }))
    const { recipes, error } = useMyRecipes()
    await flushPromises()
    expect(recipes.value).toEqual([])
    expect(error.value).toBe('Your recipes could not be loaded, please try again later.')
  })

  it('hides private recipes from everyone but the owner', async () => {
    const hidden = backend.addRecipe(me, { title: 'Secret', isPublic: false })

    const mine = useRecipe(hidden.uuid)
    await flushPromises()
    expect(mine.recipe.value?.id).toBe(hidden.uuid)
    expect(mine.isOwner.value).toBe(true)

    await signInAs(backend, backend.addAccount('someone'))
    const theirs = useRecipe(hidden.uuid)
    await flushPromises()
    expect(theirs.recipe.value).toBeNull()
    expect(theirs.error.value).toBe('We could not find that recipe.')
  })

  it('says an old numeric recipe link could not be found', async () => {
    const { error } = useRecipe('12')
    await flushPromises()
    expect(error.value).toBe('We could not find that recipe.')
  })
})
