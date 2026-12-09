import { ref, computed, watch, type Ref } from 'vue'
import { useAuthStore } from '@/stores/auth'
import {
  createRecipe,
  updateRecipe,
  isUnsaved,
  MAX_PHOTOS,
  PartialSaveError,
  type Recipe,
  type RecipeChanges,
  type RecipeIngredient,
  type RecipeInstruction,
  type NewRecipeImage,
} from '@/services/recipe-service'
import { findIngredient } from '@/data/ingredients'
import { readAsDataUrl } from '@/utils/read-as-data-url'

//the backend only takes JPEG and PNG so far, so a WebP is refused when it's uploaded
export const GALLERY_TYPES = ['image/jpeg', 'image/png', 'image/webp']
//the backend takes recipe photos up to 5MB
export const GALLERY_MAX_BYTES = 5 * 1024 * 1024

//the backend has no limit, this is so titles fit on the tiles
export const TITLE_MAX_LENGTH = 100
//the backend's limits
export const MAX_MINUTES = 24 * 60
export const QUANTITY_MAX_LENGTH = 100

//what the form edits - the yield and times are strings so they can be left blank while typing
export interface RecipeDraft {
  title: string
  description: string
  yield: string
  prepMinutes: string
  cookMinutes: string
  ingredients: RecipeIngredient[]
  instructions: RecipeInstruction[]
  gallery: NewRecipeImage[]
  isPublic: boolean
}

export const newIngredient = (): RecipeIngredient => ({
  id: crypto.randomUUID(),
  quantity: '',
  name: '',
})

export const newInstruction = (): RecipeInstruction => ({
  id: crypto.randomUUID(),
  title: '',
  body: '',
})

//returns an error message if the file can't be used in the gallery, otherwise an empty string
export const validateGalleryImage = (file: File) => {
  if (!GALLERY_TYPES.includes(file.type)) return 'Please choose JPG, PNG or WebP images.'
  if (file.size > GALLERY_MAX_BYTES) return 'Please choose images smaller than 5MB.'
  return ''
}

//turns a picked file into a gallery entry, the url is a local preview until the recipe is saved
export const createGalleryImage = async (
  file: File,
  id: string = crypto.randomUUID(),
): Promise<NewRecipeImage> => ({
  id,
  caption: '',
  url: await readAsDataUrl(file),
  file,
})

//copies everything so typing in the form never touches the loaded recipe until it's saved
const toDraft = (recipe: Recipe | null): RecipeDraft => ({
  title: recipe?.title ?? '',
  description: recipe?.description ?? '',
  yield: recipe?.yield ?? '',
  prepMinutes: String(recipe?.prepMinutes ?? 0),
  cookMinutes: String(recipe?.cookMinutes ?? 0),
  ingredients: recipe?.ingredients.map((item) => ({ ...item })) ?? [],
  instructions: recipe?.instructions.map((item) => ({ ...item })) ?? [],
  gallery: recipe?.gallery.map((item) => ({ ...item })) ?? [],
  isPublic: recipe?.isPublic ?? true,
})

//number inputs give back a number once something has been typed, whatever the type says
const isWholeNumber = (value: string) => /^\d+$/.test(String(value).trim())

//all the state and logic behind editing a recipe, so the view only has to worry about the template
export const useRecipeForm = (recipe: Ref<Recipe | null>) => {
  const auth = useAuthStore()

  const draft = ref<RecipeDraft>(toDraft(recipe.value))
  const error = ref('')
  const success = ref('')
  const loading = ref(false)

  const reset = () => {
    draft.value = toDraft(recipe.value)
    error.value = ''
  }
  //start again whenever a different recipe is loaded
  //unless only part of it was saved, when what they typed still needs saving
  let keepDraft = false
  watch(recipe, () => {
    if (!keepDraft) reset()
    keepDraft = false
  })

  const totalMinutes = computed(
    () => (Number(draft.value.prepMinutes) || 0) + (Number(draft.value.cookMinutes) || 0),
  )

  //publishing takes a recipe out of draft for good, saving leaves it however it was
  const toChanges = (current: Recipe, publish: boolean): RecipeChanges => ({
    ...current,
    isDraft: publish ? false : current.isDraft,
    isPublic: draft.value.isPublic,
    title: draft.value.title.trim(),
    description: draft.value.description.trim(),
    yield: String(draft.value.yield).trim(),
    prepMinutes: Number(draft.value.prepMinutes),
    cookMinutes: Number(draft.value.cookMinutes),
    ingredients: draft.value.ingredients.map((item) => ({
      ...item,
      quantity: item.quantity.trim(),
      name: item.name.trim(),
    })),
    instructions: draft.value.instructions.map((item) => ({
      ...item,
      title: item.title.trim(),
      body: item.body.trim(),
    })),
    gallery: draft.value.gallery.map((item) => ({ ...item, caption: item.caption.trim() })),
  })

  //the draft is always built by toDraft, so comparing it with a fresh copy of the saved recipe spots any edit,
  //including reordering (new images also differ, they carry a `file` the saved ones don't)
  const hasChanges = computed(
    () => !!recipe.value && JSON.stringify(draft.value) !== JSON.stringify(toDraft(recipe.value)),
  )

  //returns an error message for the first problem found, otherwise an empty string
  //a draft can be saved half finished, but a recipe needs ingredients and steps before anyone else sees it
  const validate = (publishing: boolean) => {
    const { title, prepMinutes, cookMinutes, ingredients, instructions, gallery } = draft.value
    const makes = String(draft.value.yield).trim()
    if (!title.trim()) return 'Please give your recipe a title.'
    if (title.trim().length > TITLE_MAX_LENGTH)
      return `Your title must be ${TITLE_MAX_LENGTH} characters or fewer.`
    if (!isWholeNumber(prepMinutes) || !isWholeNumber(cookMinutes))
      return 'Prep and cook times must be whole numbers of minutes.'
    if (Number(prepMinutes) > MAX_MINUTES || Number(cookMinutes) > MAX_MINUTES)
      return 'Prep and cook times can be up to 24 hours (1440 minutes) each.'
    if (makes && (!isWholeNumber(makes) || Number(makes) < 1))
      return 'Yield must be a whole number, like 8.'

    const blankIngredient = ingredients.findIndex((item) => !item.name.trim())
    if (blankIngredient !== -1) return `Ingredient ${blankIngredient + 1} needs a name.`

    for (const [index, item] of ingredients.entries()) {
      const name = item.name.trim()
      const found = findIngredient(name)
      if (!found) return `We don't have "${name}", please pick an ingredient from the suggestions.`
      if (ingredients.findIndex((other) => findIngredient(other.name) === found) !== index)
        return `${found.name} is in your ingredients twice.`
      if (!item.quantity.trim()) return `${found.name} needs a quantity.`
      if (item.quantity.trim().length > QUANTITY_MAX_LENGTH)
        return `Quantities must be ${QUANTITY_MAX_LENGTH} characters or fewer.`
    }

    const blankInstruction = instructions.findIndex((item) => !item.body.trim())
    if (blankInstruction !== -1) return `Step ${blankInstruction + 1} needs some instructions.`

    if (gallery.some((image) => !image.url)) return 'One of your gallery images is missing.'
    if (gallery.length > MAX_PHOTOS) return `A recipe can have up to ${MAX_PHOTOS} photos.`

    if (publishing && !ingredients.length) return 'Add at least one ingredient before publishing.'
    if (publishing && !instructions.length) return 'Add at least one step before publishing.'
    if (publishing && !makes) return 'Say how many your recipe makes before publishing.'
    return ''
  }

  //returns true once the recipe has been saved, so the view knows it can leave edit mode
  //publish: true also takes the recipe out of draft
  const submit = async ({ publish = false }: { publish?: boolean } = {}) => {
    success.value = ''
    //a published recipe has to stay complete, so every later save is checked like a publish
    const publishing = publish || recipe.value?.isDraft === false
    error.value = validate(publishing)
    if (error.value) return false

    if (!auth.user || !recipe.value) {
      error.value = 'You need to be signed in to do that.'
      return false
    }

    loading.value = true
    try {
      const wasDraft = recipe.value.isDraft
      const changes = toChanges(recipe.value, publish)
      //a new recipe isn't stored anywhere until this first save
      recipe.value = isUnsaved(recipe.value)
        ? await createRecipe(changes)
        : await updateRecipe(changes)
      //reset straight away rather than waiting for the watcher, so hasChanges is false before the view navigates
      reset()
      if (wasDraft && !recipe.value.isDraft) success.value = 'Your recipe has been published.'
      else if (recipe.value.isDraft) success.value = 'Your draft has been saved.'
      else success.value = 'Your recipe has been saved.'
      return true
    } catch (e) {
      //a new recipe that got created part way still exists, so later saves need to update it, not make another
      if (e instanceof PartialSaveError) {
        keepDraft = true
        recipe.value = e.recipe
      }
      error.value = e instanceof Error ? e.message : 'Something went wrong, please try again.'
      return false
    } finally {
      loading.value = false
    }
  }

  return { draft, error, success, loading, totalMinutes, hasChanges, reset, submit }
}
