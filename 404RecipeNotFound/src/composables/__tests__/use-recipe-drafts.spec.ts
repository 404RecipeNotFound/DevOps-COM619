import { describe, it, expect, beforeEach } from 'vitest'
import { ref } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { useMyRecipes } from '@/composables/use-my-recipes'
import { useRecipe } from '@/composables/use-recipe'
import { useRecipeForm, newIngredient } from '@/composables/use-recipe-form'
import { blankRecipe, type Recipe } from '@/services/recipe-service'
import { setSession, clearSession } from '@/auth'

//the mock services wait 300ms to feel like a real request
const waitForMock = () => new Promise((resolve) => setTimeout(resolve, 350))

const signInAs = (id: string) => setSession('mock-token', { id, email: `${id}@example.com` })

//puts a recipe straight into the mock's storage, as if it had been saved earlier
const stored = (ownerId: string, changes: Partial<Recipe> = {}): Recipe => {
  const recipe = { ...blankRecipe(ownerId), id: crypto.randomUUID(), title: 'Toast', ...changes }
  localStorage.setItem(`recipes.${recipe.id}`, JSON.stringify(recipe))
  return recipe
}

const storedRecipeCount = () =>
  Object.keys(localStorage).filter((key) => key.startsWith('recipes.')).length

describe('creating and publishing recipes', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    clearSession()
    localStorage.clear()
  })

  it('opens a blank public draft for a new recipe without storing anything', async () => {
    signInAs('me')
    const { recipe, isOwner, loading } = useRecipe('', '')
    await waitForMock()

    expect(recipe.value).toMatchObject({ id: '', ownerId: 'me', title: '', isDraft: true })
    expect(recipe.value?.isPublic).toBe(true)
    expect(isOwner.value).toBe(true)
    expect(loading.value).toBe(false)
    expect(storedRecipeCount()).toBe(0)
  })

  it('only stores a new recipe once it is saved as a draft', async () => {
    signInAs('me')
    const recipe = ref<Recipe | null>(blankRecipe('me'))
    const { draft, success, hasChanges, submit } = useRecipeForm(recipe)

    draft.value.title = 'Toast'
    expect(hasChanges.value).toBe(true)
    expect(storedRecipeCount()).toBe(0)

    expect(await submit()).toBe(true)
    expect(recipe.value?.id).not.toBe('')
    expect(recipe.value).toMatchObject({ ownerId: 'me', title: 'Toast', isDraft: true })
    expect(success.value).toBe('Your draft has been saved.')

    const { recipes } = useMyRecipes()
    await waitForMock()
    expect(recipes.value.map((r) => r.id)).toEqual([recipe.value?.id])
  })

  it('can publish a new recipe straight away, once it has ingredients and steps', async () => {
    signInAs('me')
    const recipe = ref<Recipe | null>(blankRecipe('me'))
    const { draft, error, success, submit } = useRecipeForm(recipe)

    draft.value.title = 'Toast'
    expect(await submit({ publish: true })).toBe(false)
    expect(error.value).toBe('Add at least one ingredient before publishing.')
    draft.value.ingredients = [{ ...newIngredient(), name: 'Bread' }]
    expect(await submit({ publish: true })).toBe(false)
    expect(error.value).toBe('Add at least one step before publishing.')
    //nothing was stored by the failed attempts
    expect(storedRecipeCount()).toBe(0)

    draft.value.instructions = [{ id: 's1', title: '', body: 'Toast the bread.' }]
    expect(await submit({ publish: true })).toBe(true)
    expect(recipe.value?.isDraft).toBe(false)
    expect(success.value).toBe('Your recipe has been published.')
    expect(storedRecipeCount()).toBe(1)
  })

  it('updates a saved draft rather than creating another one, then publishes it', async () => {
    signInAs('me')
    const recipe = ref<Recipe | null>(stored('me'))
    const { draft, success, submit } = useRecipeForm(recipe)
    const id = recipe.value?.id

    draft.value.title = 'Better toast'
    expect(await submit()).toBe(true)
    expect(recipe.value?.id).toBe(id)
    expect(recipe.value?.isDraft).toBe(true)

    draft.value.ingredients = [{ ...newIngredient(), name: 'Bread' }]
    draft.value.instructions = [{ id: 's1', title: '', body: 'Toast the bread.' }]
    expect(await submit({ publish: true })).toBe(true)
    expect(recipe.value).toMatchObject({ id, isDraft: false })
    expect(success.value).toBe('Your recipe has been published.')
    expect(storedRecipeCount()).toBe(1)
  })

  it('saves the public/private toggle', async () => {
    signInAs('me')
    const recipe = ref<Recipe | null>(blankRecipe('me'))
    const { draft, hasChanges, submit } = useRecipeForm(recipe)

    draft.value.title = 'Secret sauce'
    draft.value.isPublic = false
    expect(await submit()).toBe(true)
    expect(recipe.value?.isPublic).toBe(false)
    expect(hasChanges.value).toBe(false)
  })

  it('only lists the signed in users own recipes, drafts first', async () => {
    const published = stored('me', { title: 'Apple pie', isDraft: false })
    const draft = stored('me', { title: 'Zucchini bread' })
    stored('someone-else')

    signInAs('me')
    const { recipes } = useMyRecipes()
    await waitForMock()
    expect(recipes.value.map((r) => r.id)).toEqual([draft.id, published.id])
  })

  it('hides drafts and private recipes from everyone but the owner', async () => {
    const draft = stored('me')
    const hidden = stored('me', { isDraft: false, isPublic: false })

    signInAs('someone-else')
    const theirDraft = useRecipe('me', draft.id)
    const theirPrivate = useRecipe('me', hidden.id)
    await waitForMock()
    expect(theirDraft.recipe.value).toBeNull()
    expect(theirDraft.error.value).toBe('We could not find that recipe.')
    expect(theirPrivate.recipe.value).toBeNull()

    setActivePinia(createPinia())
    signInAs('me')
    const myDraft = useRecipe('me', draft.id)
    await waitForMock()
    expect(myDraft.recipe.value?.id).toBe(draft.id)
    expect(myDraft.isOwner.value).toBe(true)
  })
})
