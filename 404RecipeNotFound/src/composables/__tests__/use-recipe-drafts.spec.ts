import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { ref } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { flushPromises } from '@vue/test-utils'
import { useMyRecipes } from '@/composables/use-my-recipes'
import { useRecipe } from '@/composables/use-recipe'
import { useRecipeForm, newIngredient } from '@/composables/use-recipe-form'
import { blankRecipe, type Recipe } from '@/services/recipe-service'
import { clearSession, refreshSession } from '@/auth'
import { addSignedInChef, useFakeBackend } from '@/testing/use-fake-backend'
import { catalogueIngredient, userUuid, type FakeBackend } from '@/testing/fake-backend'

//a row as the ingredient picker adds it, with a quantity filled in
const picked = (name: string, quantity = '1') => ({
  ...newIngredient(catalogueIngredient(name).uuid, catalogueIngredient(name).name),
  quantity,
})

describe('creating and publishing recipes', () => {
  let backend: FakeBackend
  let me: string

  const signInAs = async (username: string) => {
    backend.signIn(username)
    await refreshSession()
  }

  const newRecipe = () => ref<Recipe | null>(blankRecipe(String(me)))

  beforeEach(async () => {
    setActivePinia(createPinia())
    clearSession()
    backend = useFakeBackend()
    me = addSignedInChef(backend).uuid
    addSignedInChef(backend, 'someone')
    await signInAs('chef')
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('opens a blank public draft for a new recipe without saving anything', async () => {
    const { recipe, isOwner, loading } = useRecipe('')
    await flushPromises()

    expect(recipe.value).toMatchObject({ id: '', ownerId: String(me), title: '', isDraft: true })
    expect(recipe.value?.isPublic).toBe(true)
    expect(isOwner.value).toBe(true)
    expect(loading.value).toBe(false)
    expect(backend.recipes).toHaveLength(0)
  })

  it('only creates a new recipe once it is saved', async () => {
    const recipe = newRecipe()
    const { draft, success, hasChanges, submit } = useRecipeForm(recipe)

    draft.value.title = 'Toast'
    expect(hasChanges.value).toBe(true)
    expect(backend.recipes).toHaveLength(0)

    expect(await submit()).toBe(true)
    expect(recipe.value?.id).not.toBe('')
    expect(recipe.value).toMatchObject({ ownerId: String(me), title: 'Toast', isDraft: true })
    expect(success.value).toBe('Your draft has been saved.')
    expect(backend.recipes).toMatchObject([{ title: 'Toast', authorUuid: me, isDraft: true }])

    const { recipes } = useMyRecipes()
    await flushPromises()
    expect(recipes.value.map((r) => r.id)).toEqual([recipe.value?.id])
  })

  it('saves steps, ingredients, the yield and times, and keeps what the backend cannot store on the page', async () => {
    const recipe = newRecipe()
    const { draft, submit } = useRecipeForm(recipe)

    draft.value.title = 'Shortbread'
    draft.value.prepMinutes = '2'
    draft.value.cookMinutes = '3'
    draft.value.yield = '12'
    draft.value.ingredients = [picked('Unsalted Butter', '175g'), picked('Caster Sugar', '80g')]
    draft.value.instructions = [
      { id: 's1', title: 'Cream it', body: 'Cream the butter and sugar.' },
    ]
    expect(await submit({ publish: true })).toBe(true)

    expect(backend.recipes[0]).toMatchObject({
      preparationTime: 2,
      timeToCook: 3,
      portion: 12,
      isDraft: false,
      isPublic: true,
    })
    expect(backend.steps).toMatchObject([
      { instruction: 'Cream the butter and sugar.', orderId: 1 },
    ])
    expect(backend.recipeIngredients).toMatchObject([
      { ingredientUuid: catalogueIngredient('Unsalted Butter').uuid, measurement: '175g' },
      { ingredientUuid: catalogueIngredient('Caster Sugar').uuid, measurement: '80g' },
    ])
    expect(recipe.value).toMatchObject({ yield: '12', isDraft: false })
    expect(recipe.value?.ingredients.map((i) => i.quantity)).toEqual(['175g', '80g'])
    //step titles aren't stored, but still shown until the page reloads
    expect(recipe.value?.instructions[0]?.title).toBe('Cream it')

    const reloaded = useRecipe(recipe.value!.id)
    await flushPromises()
    expect(reloaded.recipe.value).toMatchObject({
      title: 'Shortbread',
      yield: '12',
      isDraft: false,
    })
    expect(reloaded.recipe.value?.instructions.map((s) => [s.title, s.body])).toEqual([
      ['', 'Cream the butter and sugar.'],
    ])
    expect(reloaded.recipe.value?.ingredients.map((i) => i.name)).toEqual([
      'Unsalted Butter',
      'Caster Sugar',
    ])
  })

  it('keeps the uuids of steps and ingredients that were already saved', async () => {
    const recipe = newRecipe()
    const { draft, submit } = useRecipeForm(recipe)
    draft.value.title = 'Toast'
    draft.value.ingredients = [picked('Unsalted Butter')]
    draft.value.instructions = [{ id: 's1', title: '', body: 'Toast it.' }]
    await submit()
    const stepId = recipe.value!.instructions[0]!.id
    const ingredientId = recipe.value!.ingredients[0]!.id

    draft.value.instructions.push({ id: 's2', title: '', body: 'Butter it.' })
    expect(await submit()).toBe(true)

    expect(recipe.value!.instructions.map((s) => s.id)[0]).toBe(stepId)
    expect(recipe.value!.ingredients[0]!.id).toBe(ingredientId)
    expect(backend.steps.map((s) => s.instruction)).toEqual(['Toast it.', 'Butter it.'])
  })

  it('needs ingredients, steps and a yield before publishing, and saves nothing until then', async () => {
    const recipe = newRecipe()
    const { draft, error, success, submit } = useRecipeForm(recipe)

    draft.value.title = 'Toast'
    expect(await submit({ publish: true })).toBe(false)
    expect(error.value).toBe('Add at least one ingredient before publishing.')
    draft.value.ingredients = [picked('Unsalted Butter')]
    expect(await submit({ publish: true })).toBe(false)
    expect(error.value).toBe('Add at least one step before publishing.')
    draft.value.instructions = [{ id: 's1', title: '', body: 'Toast the bread.' }]
    expect(await submit({ publish: true })).toBe(false)
    expect(error.value).toBe('Add a yield before publishing.')
    expect(backend.recipes).toHaveLength(0)

    draft.value.yield = '2'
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

  it('saves the public/private toggle', async () => {
    const recipe = newRecipe()
    const { draft, hasChanges, submit } = useRecipeForm(recipe)

    draft.value.title = 'Secret sauce'
    draft.value.isPublic = false
    expect(await submit()).toBe(true)
    expect(recipe.value?.isPublic).toBe(false)
    expect(backend.recipes[0]?.isPublic).toBe(false)
    expect(hasChanges.value).toBe(false)
  })

  it('only lists the signed in users own recipes, private ones included', async () => {
    const pie = backend.addRecipe(me, { title: 'Apple pie' })
    const bread = backend.addRecipe(me, { title: 'Zucchini bread', isPublic: false })
    backend.addRecipe(userUuid('nobody'), { title: 'Not mine' })

    const { recipes } = useMyRecipes()
    await flushPromises()
    expect(recipes.value.map((r) => r.id)).toEqual([pie.uuid, bread.uuid])
  })

  it('never asks the backend for anything but a uuid', async () => {
    const before = backend.requests.length

    const numeric = useRecipe('1')
    await flushPromises()

    expect(numeric.recipe.value).toBeNull()
    expect(numeric.error.value).toBe('We could not find that recipe.')
    expect(backend.requests).toHaveLength(before)
  })

  it('reads only uuids from the backend, never a numeric id', async () => {
    const recipe = backend.addRecipe(me, {
      title: 'Toast',
      steps: ['Toast it'],
      ingredients: ['All-Purpose Flour'],
    })

    const { recipe: loaded } = useRecipe(recipe.uuid)
    await flushPromises()

    const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
    expect(loaded.value?.id).toMatch(uuid)
    expect(loaded.value?.ownerId).toBe(me)
    for (const item of [...loaded.value!.instructions, ...loaded.value!.ingredients]) {
      expect(item.id).toMatch(uuid)
    }
  })

  it('hides drafts and private recipes from everyone but the owner', async () => {
    const hidden = backend.addRecipe(me, { title: 'Secret', isPublic: false })
    const draft = backend.addRecipe(me, { title: 'Half done', isDraft: true })

    await signInAs('someone')
    const theirs = useRecipe(hidden.uuid)
    await flushPromises()
    expect(theirs.recipe.value).toBeNull()
    expect(theirs.error.value).toBe('We could not find that recipe.')
    const theirDraft = useRecipe(draft.uuid)
    await flushPromises()
    expect(theirDraft.error.value).toBe('We could not find that recipe.')

    await signInAs('chef')
    const mine = useRecipe(hidden.uuid)
    await flushPromises()
    expect(mine.recipe.value?.id).toBe(hidden.uuid)
    expect(mine.isOwner.value).toBe(true)
  })
})
