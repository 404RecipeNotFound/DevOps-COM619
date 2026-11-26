import { describe, it, expect, beforeEach } from 'vitest'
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
import { setSession, clearSession } from '@/auth'
import type { Recipe } from '@/services/recipe-service'

const item = (id: string) => ({ id, name: id })

const recipeFor = (ownerId: string): Recipe => ({
  id: 'recipe-1',
  ownerId,
  title: 'Toast',
  description: 'Bread, but better.',
  yield: '1 slice',
  prepMinutes: 1,
  cookMinutes: 2,
  ingredients: [{ id: 'i1', quantity: '1 slice', name: 'Bread' }],
  instructions: [{ id: 's1', title: 'Toast it', body: 'Put the bread in the toaster.' }],
  gallery: [],
  isDraft: false,
  isPublic: true,
})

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
  beforeEach(() => {
    setActivePinia(createPinia())
    clearSession()
    localStorage.clear()
  })

  it('only treats the signed in user as the owner of their own recipes', async () => {
    setSession('mock-token', { id: 'me', email: 'me@example.com' })
    localStorage.setItem('recipes.recipe-1', JSON.stringify(recipeFor('me')))
    localStorage.setItem(
      'recipes.recipe-2',
      JSON.stringify({ ...recipeFor('someone-else'), id: 'recipe-2' }),
    )

    //only the recipe id is needed, who owns it comes back with the recipe
    const mine = useRecipe('recipe-1')
    const theirs = useRecipe('recipe-2')
    await flushPromises()
    await new Promise((resolve) => setTimeout(resolve, 350))

    expect(mine.recipe.value?.ownerId).toBe('me')
    expect(mine.isOwner.value).toBe(true)
    expect(theirs.recipe.value?.ownerId).toBe('someone-else')
    expect(theirs.isOwner.value).toBe(false)
  })
})

describe('useRecipeForm', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    clearSession()
    localStorage.clear()
  })

  it('tracks changes and can reset back to the saved recipe', async () => {
    const recipe = ref<Recipe | null>(recipeFor('me'))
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
    setSession('mock-token', { id: 'me', email: 'me@example.com' })
    const { draft, error, submit } = useRecipeForm(ref<Recipe | null>(recipeFor('me')))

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
    setSession('mock-token', { id: 'me', email: 'me@example.com' })
    const recipe = ref<Recipe | null>(recipeFor('me'))
    const { draft, error, success, hasChanges, submit } = useRecipeForm(recipe)

    draft.value.instructions = [
      { id: 's2', title: '', body: 'Get the bread out.' },
      ...draft.value.instructions,
    ]
    expect(await submit()).toBe(true)

    expect(error.value).toBe('')
    expect(success.value).toBe('Your recipe has been saved.')
    expect(hasChanges.value).toBe(false)
    expect(recipe.value?.instructions.map((step) => step.id)).toEqual(['s2', 's1'])
    expect(JSON.parse(localStorage.getItem('recipes.recipe-1') ?? '{}').instructions).toHaveLength(
      2,
    )
  })

  it('refuses to save a recipe owned by someone else', async () => {
    setSession('mock-token', { id: 'me', email: 'me@example.com' })
    const { draft, error, submit } = useRecipeForm(ref<Recipe | null>(recipeFor('someone-else')))

    draft.value.title = 'Not my toast'
    expect(await submit()).toBe(false)
    expect(error.value).toBe('You can only edit recipes you own.')
  })

  it('rejects gallery files that are the wrong type or too large', () => {
    expect(validateGalleryImage(new File(['x'], 'notes.txt', { type: 'text/plain' }))).toBe(
      'Please choose JPG, PNG or WebP images.',
    )
    const huge = new File([new Uint8Array(1024 * 1024 + 1)], 'big.png', { type: 'image/png' })
    expect(validateGalleryImage(huge)).toBe('Please choose images smaller than 1MB.')
    expect(validateGalleryImage(new File(['x'], 'ok.png', { type: 'image/png' }))).toBe('')
  })
})
