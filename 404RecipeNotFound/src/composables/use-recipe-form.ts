import { ref, computed, watch, type Ref } from 'vue'
import { useAuthStore } from '@/stores/auth'
import {
  createRecipe,
  updateRecipe,
  isUnsaved,
  PartialSaveError,
  type Recipe,
  type RecipeChanges,
  type RecipeIngredient,
  type RecipeInstruction,
  type NewRecipeImage,
} from '@/services/recipe-service'
import { readAsDataUrl } from '@/utils/read-as-data-url'

export const GALLERY_TYPES = ['image/jpeg', 'image/png', 'image/webp']
//the backend takes recipe photos up to 5MB
export const GALLERY_MAX_BYTES = 5 * 1024 * 1024

//the backend allows up to 500, kept shorter so titles fit on the tiles
export const TITLE_MAX_LENGTH = 100

//what the form edits - the times are strings because that's what the number inputs give back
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

//v-model on a type="number" input gives back a number once something is typed, so take either
const isWholeNumber = (value: string | number) => /^\d+$/.test(String(value).trim())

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
  watch(recipe, reset)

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
    yield: draft.value.yield.trim(),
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
    if (!title.trim()) return 'Please give your recipe a title.'
    if (title.trim().length > TITLE_MAX_LENGTH)
      return `Your title must be ${TITLE_MAX_LENGTH} characters or fewer.`
    if (!isWholeNumber(prepMinutes) || !isWholeNumber(cookMinutes))
      return 'Prep and cook times must be whole numbers of minutes.'

    const blankIngredient = ingredients.findIndex((item) => !item.name.trim())
    if (blankIngredient !== -1) return `Ingredient ${blankIngredient + 1} needs a name.`

    const blankInstruction = instructions.findIndex((item) => !item.body.trim())
    if (blankInstruction !== -1) return `Step ${blankInstruction + 1} needs some instructions.`

    if (gallery.some((image) => !image.url)) return 'One of your gallery images is missing.'

    if (publishing && !ingredients.length) return 'Add at least one ingredient before publishing.'
    if (publishing && !instructions.length) return 'Add at least one step before publishing.'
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

    const user = auth.user
    if (!user || !recipe.value) {
      error.value = 'You need to be signed in to do that.'
      return false
    }
    if (user.profileId === null) {
      error.value = 'Please set up your profile before writing recipes.'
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
      if (e instanceof PartialSaveError) recipe.value = e.recipe
      error.value = e instanceof Error ? e.message : 'Something went wrong, please try again.'
      return false
    } finally {
      loading.value = false
    }
  }

  return { draft, error, success, loading, totalMinutes, hasChanges, reset, submit }
}
