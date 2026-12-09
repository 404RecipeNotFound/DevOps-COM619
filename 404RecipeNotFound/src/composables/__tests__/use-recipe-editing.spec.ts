import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { ref, nextTick } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { flushPromises } from '@vue/test-utils'
import { useEditableList } from '@/composables/use-editable-list'
import { useRecipe } from '@/composables/use-recipe'
import {
  createGalleryImage,
  useRecipeForm,
  newIngredient,
  newInstruction,
  validateGalleryImage,
} from '@/composables/use-recipe-form'
import { getRecipe, type Recipe } from '@/services/recipe-service'
import { signInAs, useFakeBackend } from '@/testing/use-fake-backend'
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
    backend = useFakeBackend()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('only treats the signed in user as the owner of their own recipes', async () => {
    const me = backend.addAccount('chef')
    const them = backend.addAccount('someone')
    await signInAs(backend, me)
    const mine = backend.addRecipe(me, { title: 'Toast' })
    const theirs = backend.addRecipe(them, { title: 'Jam' })

    //only the recipe id is needed, who owns it comes back with the recipe
    const myRecipe = useRecipe(mine.uuid)
    const theirRecipe = useRecipe(theirs.uuid)
    await flushPromises()

    expect(myRecipe.recipe.value?.ownerId).toBe(me.uuid)
    expect(myRecipe.isOwner.value).toBe(true)
    expect(theirRecipe.recipe.value?.ownerId).toBe(them.uuid)
    expect(theirRecipe.isOwner.value).toBe(false)
  })
})

describe('useRecipeForm', () => {
  let backend: FakeBackend
  //a saved recipe on the fake backend, owned by the signed in chef
  let saved: Recipe

  beforeEach(async () => {
    setActivePinia(createPinia())
    backend = useFakeBackend()
    const me = backend.addAccount('chef')
    await signInAs(backend, me)
    const row = backend.addRecipe(me, {
      title: 'Toast',
      description: 'Bread, but better.',
      steps: ['Put the bread in the toaster.'],
      ingredients: ['Caster Sugar'],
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

    const [sugar] = draft.value.ingredients
    draft.value.ingredients = [sugar!, { ...newIngredient(), name: 'Unicorn dust' }]
    expect(await submit()).toBe(false)
    expect(error.value).toContain('We don\'t have "Unicorn dust"')

    draft.value.ingredients = [sugar!, { ...newIngredient(), name: 'caster sugar' }]
    expect(await submit()).toBe(false)
    expect(error.value).toBe('Caster Sugar is in your ingredients twice.')

    draft.value.ingredients = [{ ...sugar!, quantity: ' ' }]
    expect(await submit()).toBe(false)
    expect(error.value).toBe('Caster Sugar needs a quantity.')
    draft.value.ingredients = [sugar!]

    draft.value.yield = '1.5'
    expect(await submit()).toBe(false)
    expect(error.value).toBe('Yield must be a whole number, like 8.')
    draft.value.yield = '4'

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
    expect(backend.recipes[0]?.steps.map((s) => s.instruction)).toEqual([
      'Get the bread out.',
      'Put the bread in the toaster.',
    ])
  })

  it('refuses to save a recipe owned by someone else', async () => {
    await signInAs(backend, backend.addAccount('someone'))
    const { draft, error, submit } = useRecipeForm(ref<Recipe | null>(saved))

    draft.value.title = 'Not my toast'
    expect(await submit()).toBe(false)
    expect(error.value).toBe('You can only edit recipes you own.')
    expect(backend.recipes[0]?.title).toBe('Toast')
  })

  describe('photos', () => {
    //the start of a real PNG, then a letter to tell them apart
    const photo = (name: string) => {
      const bytes = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, name.charCodeAt(0)]
      return createGalleryImage(new File([new Uint8Array(bytes)], name, { type: 'image/png' }))
    }
    const storedPhotos = () =>
      backend.recipes[0]!.photos.map((p) => atob(p.imageData).slice(-1)).join('')
    const photoRequests = () =>
      backend.requests.filter((r) => r.path.includes('/photos')).map((r) => r.method)

    const formWithPhotos = async (names: string) => {
      const form = useRecipeForm(ref<Recipe | null>(saved))
      form.draft.value.gallery = await Promise.all([...names].map(photo))
      expect(await form.submit()).toBe(true)
      expect(storedPhotos()).toBe(names)
      backend.requests.length = 0
      return form
    }

    it('leaves the other photos alone when adding or removing some', async () => {
      const { draft, submit } = await formWithPhotos('abc')

      draft.value.gallery = [...draft.value.gallery.filter((_, i) => i !== 1), await photo('d')]
      expect(await submit()).toBe(true)

      expect(storedPhotos()).toBe('acd')
      expect(photoRequests()).toEqual(['POST', 'DELETE'])
    })

    it('does nothing when the photos have not changed', async () => {
      const { draft, submit } = await formWithPhotos('abc')

      draft.value.title = 'Better toast'
      expect(await submit()).toBe(true)

      expect(photoRequests()).toEqual([])
    })

    it('reorders and replaces photos, even when the gallery is full', async () => {
      const { draft, submit } = await formWithPhotos('abcdefghij')

      const [a, b, ...rest] = draft.value.gallery
      draft.value.gallery = [b!, a!, ...rest.slice(0, -1), await photo('z')]
      expect(await submit()).toBe(true)

      expect(storedPhotos()).toBe('bacdefghiz')
    })

    it('keeps the form open with the rest to save when an upload fails', async () => {
      const recipe = ref<Recipe | null>(saved)
      const { draft, error, hasChanges, submit } = useRecipeForm(recipe)
      draft.value.title = 'Better toast'
      draft.value.gallery = [await photo('a')]
      vi.stubGlobal('fetch', async (path: string, init: RequestInit) =>
        path.endsWith('/photos') ? new Response(null, { status: 413 }) : backend.fetch(path, init),
      )

      expect(await submit()).toBe(false)
      await nextTick()
      expect(error.value).toContain('One of your photos is too large.')
      expect(recipe.value?.title).toBe('Better toast')
      expect(hasChanges.value).toBe(true)

      vi.stubGlobal('fetch', backend.fetch)
      expect(await submit()).toBe(true)
      expect(storedPhotos()).toBe('a')
    })

    it('allows up to 10', async () => {
      const { draft, error, submit } = await formWithPhotos('abcdefghij')
      draft.value.gallery = [...draft.value.gallery, await photo('k')]
      expect(await submit()).toBe(false)
      expect(error.value).toBe('A recipe can have up to 10 photos.')
    })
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
