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
  createGalleryImage,
} from '@/composables/use-recipe-form'
import { clearSession, refreshSession } from '@/auth'
import { getRecipe, type Recipe } from '@/services/recipe-service'
import { addSignedInChef, useFakeBackend } from '@/testing/use-fake-backend'
import { catalogueIngredient, type FakeBackend } from '@/testing/fake-backend'

//a row as the ingredient picker adds it, with a quantity filled in
const picked = (name: string, quantity = '1') => ({
  ...newIngredient(catalogueIngredient(name).uuid, catalogueIngredient(name).name),
  quantity,
})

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
    const me = addSignedInChef(backend).uuid
    const them = addSignedInChef(backend, 'someone').uuid
    backend.signIn('chef')
    await refreshSession()
    const mine = backend.addRecipe(me, { title: 'Toast' })
    const theirs = backend.addRecipe(them, { title: 'Jam' })

    //only the recipe id is needed, who owns it comes back with the recipe
    const myRecipe = useRecipe(mine.uuid)
    const theirRecipe = useRecipe(theirs.uuid)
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
    const me = addSignedInChef(backend).uuid
    addSignedInChef(backend, 'someone')
    backend.signIn('chef')
    await refreshSession()
    const row = backend.addRecipe(me, {
      title: 'Toast',
      description: 'Bread, but better.',
      steps: ['Put the bread in the toaster.'],
      ingredients: [{ name: 'All-Purpose Flour', measurement: '250g' }],
    })
    saved = await getRecipe(row.uuid)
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

  it('validates the title, times, yield and list items the way the backend would', async () => {
    const { draft, error, submit } = useRecipeForm(ref<Recipe | null>(saved))
    const fails = async (message: string) => {
      expect(await submit()).toBe(false)
      expect(error.value).toBe(message)
    }

    draft.value.title = '  '
    await fails('Please give your recipe a title.')

    draft.value.title = 'Toast'
    draft.value.prepMinutes = '-5'
    await fails('Prep and cook times must be whole numbers of minutes.')
    draft.value.prepMinutes = '1441'
    await fails('Prep and cook times can be at most 1440 minutes (24 hours).')

    draft.value.prepMinutes = '5'
    draft.value.yield = '0'
    await fails('The yield must be a whole number of at least 1.')
    draft.value.yield = 'lots'
    await fails('The yield must be a whole number of at least 1.')
    //a published recipe has to keep its yield
    draft.value.yield = ''
    await fails('Add a yield before publishing.')

    draft.value.yield = '4'
    draft.value.ingredients = [...draft.value.ingredients, newIngredient()]
    await fails('Please choose an ingredient for row 2.')
    draft.value.ingredients = [draft.value.ingredients[0]!, picked('Caster Sugar', ' ')]
    await fails('Please give a quantity for Caster Sugar.')
    draft.value.ingredients = [draft.value.ingredients[0]!, picked('Caster Sugar', 'x'.repeat(101))]
    await fails('The quantity for Caster Sugar must be 100 characters or fewer.')
    draft.value.ingredients = [draft.value.ingredients[0]!, picked('All-Purpose Flour')]
    await fails('All-Purpose Flour is in the list twice.')

    draft.value.ingredients = draft.value.ingredients.slice(0, 1)
    draft.value.instructions = [newInstruction()]
    await fails('Step 1 needs some instructions.')
    expect(backend.requests.filter((r) => r.method === 'PUT')).toHaveLength(0)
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
      [...backend.steps].sort((a, b) => a.orderId - b.orderId).map((s) => s.instruction),
    ).toEqual(['Get the bread out.', 'Put the bread in the toaster.'])
  })

  it('saves every ingredient with its quantity, in the order of the form', async () => {
    const recipe = ref<Recipe | null>(saved)
    const { draft, submit } = useRecipeForm(recipe)

    draft.value.ingredients = [
      picked('Large Eggs', '2'),
      ...draft.value.ingredients,
      picked('Unsalted Butter', '1 knob'),
    ]
    expect(await submit()).toBe(true)

    //ingredients have no order field, they come back in the order they were sent
    expect(recipe.value?.ingredients.map((i) => [i.name, i.quantity])).toEqual([
      ['Large Eggs', '2'],
      ['All-Purpose Flour', '250g'],
      ['Unsalted Butter', '1 knob'],
    ])
    expect(backend.recipeIngredients.map((row) => row.measurement)).toEqual(['2', '250g', '1 knob'])
  })

  it('uploads new photos, deletes removed ones and re-uploads to change the order', async () => {
    const recipe = ref<Recipe | null>(saved)
    const { draft, submit } = useRecipeForm(recipe)
    const png = (name: string, byte: number) =>
      new File([new Uint8Array([0x89, 0x50, byte])], name, { type: 'image/png' })

    draft.value.gallery = [
      await createGalleryImage(png('one.png', 1)),
      await createGalleryImage(png('two.png', 2)),
    ]
    expect(await submit()).toBe(true)
    expect(backend.photos.map((p) => p.orderId)).toEqual([1, 2])
    const [one, two] = recipe.value!.gallery
    expect(one!.url).toMatch(/^data:image\/png;base64,/)

    //adding to the end leaves the existing ones alone
    draft.value.gallery = [...draft.value.gallery, await createGalleryImage(png('three.png', 3))]
    const before = backend.requests.length
    expect(await submit()).toBe(true)
    const photoRequests = backend.requests.slice(before).filter((r) => r.path.includes('/photos'))
    expect(photoRequests.map((r) => r.method)).toEqual(['POST'])
    expect(recipe.value!.gallery.slice(0, 2).map((p) => p.id)).toEqual([one!.id, two!.id])

    //moving the last one to the front means the rest go again behind it
    const [, , three] = draft.value.gallery
    draft.value.gallery = [three!, ...draft.value.gallery.slice(0, 2)]
    expect(await submit()).toBe(true)
    expect(recipe.value!.gallery.map((p) => p.url)).toEqual([three!.url, one!.url, two!.url])
    expect(backend.photos).toHaveLength(3)

    draft.value.gallery = draft.value.gallery.slice(0, 1)
    expect(await submit()).toBe(true)
    expect(backend.photos).toHaveLength(1)
  })

  it('shows the photos that were really saved when changing them fails part way', async () => {
    const one = backend.addPhoto(saved.id, 'AQ==')
    const two = backend.addPhoto(saved.id, 'Ag==')
    const recipe = ref<Recipe | null>(await getRecipe(saved.id))
    const { draft, error, submit } = useRecipeForm(recipe)
    //moving the second photo to the front deletes both and uploads them again, but the deletes are refused
    const handle = backend.handle.bind(backend)
    vi.spyOn(backend, 'handle').mockImplementation((request) =>
      request.method === 'DELETE' && request.path.includes('/photos/')
        ? { status: 403, body: { detail: 'Forbidden' } }
        : handle(request),
    )

    draft.value.gallery = [draft.value.gallery[1]!, draft.value.gallery[0]!]
    expect(await submit()).toBe(false)

    expect(error.value).toBe(
      'Your recipe was saved, but not all of its photos: You can only edit recipes you own. Please try again.',
    )
    //the first photo on the page is the backend's first photo, the one its tile shows
    expect(backend.photos.map((p) => p.uuid)).toEqual([one.uuid, two.uuid])
    expect(recipe.value!.gallery.map((p) => p.id)).toEqual([one.uuid, two.uuid])
    expect(draft.value.gallery.map((p) => p.id)).toEqual([one.uuid, two.uuid])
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
      'Please choose JPG or PNG images.',
    )
    const huge = new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'big.png', { type: 'image/png' })
    expect(validateGalleryImage(huge)).toBe('Please choose images smaller than 5MB.')
    expect(validateGalleryImage(new File(['x'], 'ok.png', { type: 'image/png' }))).toBe('')
  })
})
