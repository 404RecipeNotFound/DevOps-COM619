import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { ref, nextTick } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { flushPromises } from '@vue/test-utils'
import { useEditableList } from '@/composables/use-editable-list'
import { useRecipe } from '@/composables/use-recipe'
import {
  useRecipeForm,
  newIngredient,
  newInstruction,
  validateGalleryImage,
} from '@/composables/use-recipe-form'
import { clearSession, refreshSession } from '@/auth'
import { getRecipe, type Recipe } from '@/services/recipe-service'
import { addSignedInChef, useFakeBackend } from '@/testing/use-fake-backend'
import type { FakeBackend } from '@/testing/fake-backend'

const item = (id: string) => ({ id, name: id })

describe('useEditableList', () => {
  it('adds, updates and removes items without mutating the old array', () => {
    const items = ref([item('a'), item('b')])
    const original = items.value
    const { add, update, remove } = useEditableList(items)

    add(item('c'))
    update(0, { name: 'changed' })
    remove(1)

    expect(items.value.map((i) => i.name)).toEqual(['changed', 'c'])
    expect(original.map((i) => i.name)).toEqual(['a', 'b'])
  })

  it('adds several items in one change', () => {
    const items = ref([item('a')])
    const set = vi.fn<(next: { id: string; name: string }[]) => void>()
    //like defineModel, where the list only updates once the parent re-renders
    const model = {
      get value() {
        return items.value
      },
      set value(next) {
        set(next)
      },
    }
    const { add } = useEditableList(model as typeof items)

    add(item('b'), item('c'))

    expect(set).toHaveBeenCalledTimes(1)
    expect(set.mock.calls[0]![0].map((i: { id: string }) => i.id)).toEqual(['a', 'b', 'c'])
  })

  it('reorders items and ignores moves past either end', () => {
    const items = ref([item('a'), item('b'), item('c')])
    const { moveUp, moveDown, move } = useEditableList(items)

    moveDown(0)
    expect(items.value.map((i) => i.id)).toEqual(['b', 'a', 'c'])
    moveUp(2)
    expect(items.value.map((i) => i.id)).toEqual(['b', 'c', 'a'])

    moveUp(0)
    moveDown(2)
    move(0, 10)
    expect(items.value.map((i) => i.id)).toEqual(['b', 'c', 'a'])
  })
})

describe('useRecipe', () => {
  let backend: FakeBackend

  beforeEach(async () => {
    setActivePinia(createPinia())
    clearSession()
    backend = useFakeBackend()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('only treats the signed in user as the owner of their own recipes', async () => {
    const me = addSignedInChef(backend).profileId!
    const them = addSignedInChef(backend, 'someone').profileId!
    backend.signIn('chef')
    await refreshSession()
    const mine = backend.addRecipe(me, { title: 'Toast' })
    const theirs = backend.addRecipe(them, { title: 'Jam' })

    //only the recipe id is needed, who owns it comes back with the recipe
    const myRecipe = useRecipe(String(mine.id))
    const theirRecipe = useRecipe(String(theirs.id))
    await flushPromises()

    expect(myRecipe.recipe.value?.ownerId).toBe(String(me))
    expect(myRecipe.isOwner.value).toBe(true)
    expect(theirRecipe.recipe.value?.ownerId).toBe(String(them))
    expect(theirRecipe.isOwner.value).toBe(false)
  })
})

describe('useRecipeForm', () => {
  let backend: FakeBackend
  //a saved recipe on the fake backend, owned by the signed in chef
  let saved: Recipe

  beforeEach(async () => {
    setActivePinia(createPinia())
    clearSession()
    backend = useFakeBackend()
    const me = addSignedInChef(backend).profileId!
    addSignedInChef(backend, 'someone')
    backend.signIn('chef')
    await refreshSession()
    const row = backend.addRecipe(me, {
      title: 'Toast',
      description: 'Bread, but better.',
      steps: ['Put the bread in the toaster.'],
      ingredients: ['Bread'],
    })
    saved = await getRecipe(String(row.id))
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('tracks changes and can reset back to the saved recipe', async () => {
    const recipe = ref<Recipe | null>(saved)
    const { draft, hasChanges, reset } = useRecipeForm(recipe)

    expect(hasChanges.value).toBe(false)
    draft.value.ingredients = [...draft.value.ingredients, newIngredient()]
    expect(hasChanges.value).toBe(true)

    reset()
    await nextTick()
    expect(hasChanges.value).toBe(false)
    expect(recipe.value?.ingredients).toHaveLength(1)
  })

  it('validates the title, times and blank list items', async () => {
    const { draft, error, submit } = useRecipeForm(ref<Recipe | null>(saved))

    draft.value.title = '  '
    expect(await submit()).toBe(false)
    expect(error.value).toBe('Please give your recipe a title.')

    draft.value.title = 'Toast'
    draft.value.prepMinutes = '-5'
    expect(await submit()).toBe(false)
    expect(error.value).toBe('Prep and cook times must be whole numbers of minutes.')

    draft.value.prepMinutes = '5'
    draft.value.ingredients = [...draft.value.ingredients, newIngredient()]
    expect(await submit()).toBe(false)
    expect(error.value).toBe('Ingredient 2 needs a name.')

    draft.value.ingredients = draft.value.ingredients.slice(0, 1)
    draft.value.instructions = [newInstruction()]
    expect(await submit()).toBe(false)
    expect(error.value).toBe('Step 1 needs some instructions.')
  })

  it('saves the owners changes, in their new order', async () => {
    const recipe = ref<Recipe | null>(saved)
    const { draft, error, success, hasChanges, submit } = useRecipeForm(recipe)

    draft.value.instructions = [
      { id: 'new-step', title: '', body: 'Get the bread out.' },
      ...draft.value.instructions,
    ]
    expect(await submit()).toBe(true)

    expect(error.value).toBe('')
    expect(success.value).toBe('Your recipe has been saved.')
    expect(hasChanges.value).toBe(false)
    expect(recipe.value?.instructions.map((step) => step.body)).toEqual([
      'Get the bread out.',
      'Put the bread in the toaster.',
    ])
    expect(
      [...backend.steps].sort((a, b) => a.order_id - b.order_id).map((s) => s.instruction),
    ).toEqual(['Get the bread out.', 'Put the bread in the toaster.'])
  })

  it('links every ingredient in the order of the form', async () => {
    const recipe = ref<Recipe | null>(saved)
    const { draft, submit } = useRecipeForm(recipe)

    draft.value.ingredients = [
      { id: 'a', quantity: '2', name: 'Eggs' },
      ...draft.value.ingredients,
      { id: 'b', quantity: '1 knob', name: 'Butter' },
    ]
    expect(await submit()).toBe(true)

    //ingredients have no order field, they come back in the order they were linked
    expect(recipe.value?.ingredients.map((i) => i.name)).toEqual(['Eggs', 'Bread', 'Butter'])
    const names = backend.links.map(
      (link) => backend.ingredients.find((i) => i.id === link.ingredient_id)!.name,
    )
    expect(names).toEqual(['Eggs', 'Bread', 'Butter'])
  })

  it('refuses to save a recipe owned by someone else', async () => {
    backend.signIn('someone')
    await refreshSession()
    const { draft, error, submit } = useRecipeForm(ref<Recipe | null>(saved))

    draft.value.title = 'Not my toast'
    expect(await submit()).toBe(false)
    expect(error.value).toBe('You can only edit recipes you own.')
    expect(backend.recipes[0]?.title).toBe('Toast')
  })

  it('rejects gallery files that are the wrong type or too large', () => {
    expect(validateGalleryImage(new File(['x'], 'notes.txt', { type: 'text/plain' }))).toBe(
      'Please choose JPG, PNG or WebP images.',
    )
    const huge = new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'big.png', { type: 'image/png' })
    expect(validateGalleryImage(huge)).toBe('Please choose images smaller than 5MB.')
    expect(validateGalleryImage(new File(['x'], 'ok.png', { type: 'image/png' }))).toBe('')
  })
})
