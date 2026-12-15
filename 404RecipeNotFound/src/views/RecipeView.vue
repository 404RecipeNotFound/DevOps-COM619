<script setup lang="ts">
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { useRoute, useRouter, onBeforeRouteLeave } from 'vue-router'
import layout from '@/components/layouts/main-layout.vue'
import hero from '@/components/heros/recipe-hero.vue'
import textContainer from '@/components/containers/custom-description-container.vue'
import recipeMetaValue from '@/components/recipes/recipe-meta-value.vue'
import horizontalBorderDivider from '@/components/dividers/horizontal-border-divider.vue'
import recipeDetailedMetaValue from '@/components/recipes/recipe-detailed-meta-value.vue'
import recipeMetaValueContainer from '@/components/recipes/recipe-section-details-container.vue'
import recipeGallery from '@/components/recipes/recipe-gallery.vue'
import recipeIngredientsEditor from '@/components/recipes/edit/recipe-ingredients-editor.vue'
import recipeInstructionsEditor from '@/components/recipes/edit/recipe-instructions-editor.vue'
import recipeGalleryEditor from '@/components/recipes/edit/recipe-gallery-editor.vue'
import recipeVisibilityToggle from '@/components/recipes/edit/recipe-visibility-toggle.vue'
import recipeHeroActions from '@/components/recipes/recipe-hero-actions.vue'
import recipeSectionTabs from '@/components/recipes/recipe-section-tabs.vue'
import deleteRecipeModal, {
  type DeletableRecipe,
} from '@/components/recipes/delete-recipe-modal.vue'
import labelledInput from '@/components/forms/inputs/labelled-input.vue'
import labelledTextarea from '@/components/forms/inputs/labelled-textarea.vue'
import formError from '@/components/forms/alerts/form-error.vue'
import successBanner from '@/components/forms/alerts/success-banner.vue'
import commentSection from '@/components/comments/comment-section.vue'
import { useRecipe } from '@/composables/use-recipe'
import { useRecipeForm } from '@/composables/use-recipe-form'
import { reportHref } from '@/config/app'
import { useAuthStore } from '@/stores/auth'
import {
  getReactions,
  setFavourited,
  setLiked,
  type RecipeReactions,
} from '@/services/recipe-service'

//one page for reading a recipe (guest.recipe, open to anyone), editing it (auth.recipe.edit, owner only)
//and writing a new one (auth.recipe.new, where recipeId is empty)
const props = withDefaults(
  defineProps<{
    recipeId: string
    editing?: boolean
  }>(),
  { editing: false },
)

const route = useRoute()
const router = useRouter()

// Read the 'section' query param, defaulting to 'instructions' if not present
const currentSection = computed(() => {
  return (route.query.section as string) || 'instructions'
})

const { recipe, loading, error: loadError, isOwner } = useRecipe(() => props.recipeId)
const {
  draft,
  error,
  success,
  loading: saving,
  totalMinutes,
  hasChanges,
  reset,
  submit,
} = useRecipeForm(recipe)

//only the owner ever sees the form, everyone else gets the read only page
const isEditing = computed(() => props.editing && isOwner.value)

//built from the recipe rather than the URL, as a new recipe only gets its id (and so a page) when it's first saved
const viewRoute = computed(() => ({
  name: 'guest.recipe',
  params: { recipeId: recipe.value?.id || props.recipeId },
  query: { section: currentSection.value },
}))

//comments only make sense on a published recipe, and stay out of the way while editing
const showComments = computed(() => !!recipe.value && !recipe.value.isDraft && !isEditing.value)

//where the edit icon on the hero goes, keeping the section that's open. undefined hides it
const editRoute = computed(() =>
  isOwner.value ? { ...viewRoute.value, name: 'auth.recipe.edit' } : undefined,
)

//the flag icon on the hero emails the team (Online Safety Act reporting), the subject names the recipe.
//the owner doesn't get one, and a new recipe has nothing to report yet
const recipeReportHref = computed(() =>
  recipe.value?.id && !isOwner.value
    ? reportHref(`Report a recipe: ${recipe.value.title} (recipe ${recipe.value.id})`)
    : undefined,
)

//the hero shows the first photo in the gallery (following the draft while editing), and no picture without one
const heroImage = computed(
  () => (isEditing.value ? draft.value.gallery : recipe.value?.gallery)?.[0]?.url ?? '',
)

//like and favourite on the hero, the same as on a recipe tile. only a published recipe can be reacted to
const auth = useAuthStore()
const canReact = computed(() => !!recipe.value?.id && !recipe.value.isDraft)

//the counts need an account to read, so someone signed out just gets the buttons
const reactions = ref<RecipeReactions | null>(null)
watch(
  [() => (canReact.value ? recipe.value?.id : ''), () => auth.user?.id],
  async ([recipeId, userId]) => {
    reactions.value = null
    if (!recipeId || !userId) return
    //a failed lookup leaves the buttons without counts rather than stopping the page
    const loaded = await getReactions(recipeId).catch(() => null)
    if (recipe.value?.id === recipeId) reactions.value = loaded
  },
  { immediate: true },
)

//liking and favouriting need an account, so signed out users are sent to sign in first
const requireSignIn = async (what: string) => {
  if (auth.isLoggedIn) return
  await router.push({ name: 'guest.auth', query: { redirect: route.fullPath } })
  throw new Error(`Sign in to ${what} recipes.`)
}

const saveLike = async (liked: boolean) => {
  await requireSignIn('like')
  await setLiked(recipe.value!.id, liked)
}

const saveFavourite = async (favourited: boolean) => {
  await requireSignIn('favourite')
  await setFavourited(recipe.value!.id, favourited)
}

//the comments start closed and are opened by the icon on the hero, or by arriving on a link to #comments.
//they aren't loaded until then, and closing only hides them so a half written comment isn't lost
const commentsOpen = ref(false)
const commentsLoaded = ref(false)

const openComments = async (behavior: ScrollBehavior) => {
  commentsOpen.value = true
  commentsLoaded.value = true
  await nextTick()
  document.getElementById('comments')?.scrollIntoView({ behavior })
}

const toggleComments = () => {
  if (!commentsOpen.value) {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    openComments(reduceMotion ? 'auto' : 'smooth')
    return
  }
  commentsOpen.value = false
  //otherwise refreshing would open them again
  if (route.hash) router.replace({ query: route.query, hash: '' })
}

//the button at the end of the recipe and the hide button in the comments take each other's place, so keyboard focus
//has to be moved along with them
const showCommentsButton = ref<HTMLButtonElement | null>(null)

const openFromEnd = async () => {
  toggleComments()
  await nextTick()
  document.getElementById('comments')?.focus({ preventScroll: true })
}

const closeFromComments = async () => {
  toggleComments()
  await nextTick()
  showCommentsButton.value?.focus()
}

//links like a tile's comment count go to #comments, but there's nothing to scroll to until the recipe has loaded,
//which is after the router has already tried
watch(
  [showComments, () => route.hash],
  ([show, hash]) => {
    if (show && hash === '#comments') openComments('auto')
  },
  { immediate: true },
)

const heroText = computed(
  () =>
    (isEditing.value ? draft.value.title : recipe.value?.title) ||
    (recipe.value?.isDraft ? 'New recipe' : 'Recipe'),
)

const minutes = (value: number) => `${value} mins`

//side padding for everything on the page (and the save bar), narrower on smaller screens
const pagePadding = 'px-4 md:px-12 lg:px-64'

//shown on the section tabs, counting the draft while editing so they follow along as things are added
const sectionCounts = computed(() => {
  const source = isEditing.value ? draft.value : recipe.value
  if (!source) return {}
  return {
    instructions: source.instructions.length,
    ingrediants: source.ingredients.length,
    gallery: source.gallery.length,
  }
})

//save bar buttons, matching the profile form's cancel and save buttons
const barButton =
  'py-2.5 px-4 rounded-lg font-body text-xs whitespace-nowrap hover:cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed'
const outlineButton = 'border border-(--colour-header-border) text-(--colour-accents)'
const filledButton = 'bg-(--colour-accents) text-(--accent-text-colour)'
const dangerButton =
  'border border-red-700/40 text-red-700 dark:border-red-400/40 dark:text-red-400'
//on mobile the save bar's buttons share the row evenly
const grow = 'max-md:flex-1'

//anyone who isn't the owner and lands on the edit URL is sent back once we know who owns the recipe
watch(
  [() => props.editing, recipe, isOwner],
  () => {
    if (props.editing && recipe.value && !isOwner.value) router.replace(viewRoute.value)
  },
  { immediate: true },
)

//don't keep showing "saved" from last time once they start editing again
watch(
  () => props.editing,
  (editing) => {
    if (editing) success.value = ''
  },
)

//publish also takes the recipe out of draft, the plain form submit just saves
const save = async (publish = false) => {
  const isNew = !recipe.value?.id
  if (!(await submit({ publish }))) return
  //a new recipe swaps the blank editor for its page, so the back button doesn't reopen an empty form
  if (isNew) router.replace(viewRoute.value)
  else router.push(viewRoute.value)
}

//cancel goes back to whichever page opened the editor - My recipes, the recipe page, etc.
//the section tabs replace their history entry while editing, so one step back always leaves the editor.
//if there's nothing to go back to (the edit link was opened directly) fall back to somewhere sensible
const cancel = () => {
  if (router.options.history.state.back) {
    router.back()
    return
  }
  router.push(recipe.value?.isDraft ? { name: 'user.recipes' } : viewRoute.value)
}

//the recipe the delete modal is asking about, null while it's closed
const recipeToDelete = ref<DeletableRecipe | null>(null)

//there's nothing left to edit or go back to, so it's off to My recipes, which says what was deleted.
//replace rather than push, so the back button doesn't return to the deleted recipe's editor.
//any unsaved changes went with the recipe, so they're dropped first or leaving would ask about them
const onDeleted = (deleted: DeletableRecipe) => {
  recipeToDelete.value = null
  reset()
  router.replace({ name: 'user.recipes', state: { deletedRecipe: deleted.title } })
}

//ask before throwing away unsaved changes, whether that's cancel, a link or the back button.
//a new recipe that was never saved just disappears, as it was only ever held in this page
onBeforeRouteLeave(() => {
  if (
    hasChanges.value &&
    !window.confirm('You have unsaved changes to this recipe. Leave without saving?')
  ) {
    return false
  }
  reset()
})

//and the same for closing or refreshing the tab
const onBeforeUnload = (event: BeforeUnloadEvent) => {
  if (hasChanges.value) event.preventDefault()
}
onMounted(() => window.addEventListener('beforeunload', onBeforeUnload))
onBeforeUnmount(() => window.removeEventListener('beforeunload', onBeforeUnload))
</script>

<template>
  <layout>
    <template #content>
      <!--only ever has a message for the owner, straight after they save or publish-->
      <success-banner v-model="success" />
      <hero :hero-text="heroText" :image-url="heroImage">
        <template v-if="recipe && !isEditing" #actions>
          <recipe-hero-actions
            :is-draft="recipe.isDraft"
            :is-public="recipe.isPublic"
            :has-comments="showComments"
            :comments-open="commentsOpen"
            :edit-route="editRoute"
            :report-href="recipeReportHref"
            :can-react="canReact"
            :reactions="reactions"
            :save-like="saveLike"
            :save-favourite="saveFavourite"
            @toggle-comments="toggleComments"
          />
        </template>
      </hero>
      <p
        v-if="loading && !recipe"
        class="py-3 font-body text-sm text-(--colour-text-muted)"
        :class="pagePadding"
      >
        Loading recipe...
      </p>
      <form-error v-else-if="loadError" :error="loadError" class="py-3" :class="pagePadding" />
      <!--Recipe details container, a form while the owner is editing-->
      <component
        :is="isEditing ? 'form' : 'article'"
        v-else-if="recipe"
        class="flex flex-col w-full py-3 gap-y-3"
        :class="[pagePadding, isEditing && 'pb-0']"
        :novalidate="isEditing || undefined"
        @submit.prevent="save()"
      >
        <!--Recipe description-->
        <section v-if="isEditing" class="flex flex-col gap-y-3">
          <labelled-input v-model="draft.title" label="Title" placeholder="e.g. Banana bread" />
          <labelled-textarea
            v-model="draft.description"
            label="Description"
            placeholder="What makes this recipe special?"
            :rows="5"
          />
        </section>
        <section v-else>
          <textContainer class="min-h-32">{{ recipe.description }}</textContainer>
        </section>
        <horizontalBorderDivider />
        <!--recipe metadata section-->
        <!--yield gets its own row on mobile, with prep/cook then the total two to a row beneath it-->
        <section
          v-if="isEditing"
          class="grid grid-cols-2 gap-3 w-full h-auto py-2 md:flex md:flex-row md:items-end"
        >
          <labelled-input
            v-model="draft.yield"
            type="number"
            class="col-span-2 grow"
            label="Yield (portions)"
            placeholder="e.g. 8"
          />
          <labelled-input v-model="draft.prepMinutes" type="number" label="Prep (mins)" />
          <labelled-input v-model="draft.cookMinutes" type="number" label="Cook (mins)" />
          <recipeMetaValue meta-heading="Total" :value="minutes(totalMinutes)" />
        </section>
        <section v-else class="flex flex-row w-full h-auto py-2 items-center justify-between">
          <recipeMetaValue meta-heading="Yield" :value="recipe.yield || '-'" />
          <recipeMetaValue meta-heading="Prep" :value="minutes(recipe.prepMinutes)" />
          <recipeMetaValue meta-heading="Cook" :value="minutes(recipe.cookMinutes)" />
          <recipeMetaValue
            meta-heading="Total"
            :value="minutes(recipe.prepMinutes + recipe.cookMinutes)"
          />
        </section>
        <horizontalBorderDivider />
        <section class="flex flex-col w-full h-grow items-center justify-between">
          <!--on mobile the tabs fill the row-->
          <div class="flex flex-col w-full py-4 md:flex-row md:items-center">
            <!--while editing, switching section mustn't add history, so cancel's "go back" leaves the editor-->
            <recipeSectionTabs
              :current="currentSection"
              :counts="sectionCounts"
              :replace="isEditing"
            />
          </div>
          <horizontalBorderDivider />
          <div class="flex flex-col w-full">
            <recipeMetaValueContainer
              header="Let's get baking!"
              :helper="
                isEditing
                  ? 'Add, reorder or remove the steps of your recipe.'
                  : 'Here are the ordered instructions for our recipe'
              "
              v-if="currentSection == 'instructions'"
            >
              <recipeInstructionsEditor v-if="isEditing" v-model="draft.instructions" />
              <template v-else>
                <recipeDetailedMetaValue
                  v-for="(step, index) in recipe.instructions"
                  :key="step.id"
                  :meta="index + 1"
                  :header="step.title || `Step ${index + 1}`"
                  :body="step.body"
                />
                <li
                  v-if="!recipe.instructions.length"
                  class="font-body text-sm text-(--colour-text-muted)"
                >
                  No steps have been added yet.
                </li>
              </template>
            </recipeMetaValueContainer>
            <recipeMetaValueContainer
              header="What you'll need!"
              :helper="
                isEditing
                  ? 'Add, reorder or remove the ingredients your recipe needs.'
                  : 'Here are the ingredients this recipe requires.'
              "
              v-else-if="currentSection == 'ingrediants'"
            >
              <recipeIngredientsEditor v-if="isEditing" v-model="draft.ingredients" />
              <template v-else>
                <recipeDetailedMetaValue
                  v-for="(ingredient, index) in recipe.ingredients"
                  :key="ingredient.id"
                  :meta="index + 1"
                  :header="ingredient.name"
                  :body="ingredient.quantity"
                />
                <li
                  v-if="!recipe.ingredients.length"
                  class="font-body text-sm text-(--colour-text-muted)"
                >
                  No ingredients have been added yet.
                </li>
              </template>
            </recipeMetaValueContainer>
            <recipeMetaValueContainer
              header="Gallery"
              :helper="
                isEditing
                  ? 'Add, reorder, caption or remove photos of your recipe.'
                  : 'See how this recipe turned out.'
              "
              v-else-if="currentSection == 'gallery'"
            >
              <recipeGalleryEditor v-if="isEditing" v-model="draft.gallery" />
              <recipeGallery v-else :images="recipe.gallery" />
            </recipeMetaValueContainer>
            <div v-else>No data available</div>
          </div>
        </section>
        <!--save bar, styled like the header. sticky (not fixed) as the form's last child: it pins to the bottom
        of the window while editing, but can't leave the form, so it stops above the site footer (and its
        disclaimer) instead of covering it, and scrolls up under the header (z-50) rather than over it.
        the negative margins cancel the form's page padding so it still spans the full width.
        on mobile the visibility toggle sits above one row of equal width buttons, on desktop it's all one line-->
        <footer
          v-if="isEditing"
          class="custom-header sticky bottom-0 z-40 -mx-4 md:-mx-12 lg:-mx-64 flex flex-col gap-3 border-t shadow-xs pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:py-4"
          :class="pagePadding"
        >
          <form-error :error="error" />
          <div class="flex flex-col gap-3 md:flex-row md:items-center">
            <recipeVisibilityToggle v-model="draft.isPublic" class="md:mr-auto" />
            <!--delete keeps to its icon on mobile so the other buttons still share the row evenly-->
            <div class="flex flex-row gap-2 md:gap-3">
              <button
                v-if="recipe.id"
                type="button"
                aria-label="Delete recipe"
                :disabled="saving"
                class="flex flex-row items-center justify-center gap-x-1.5 md:mr-3"
                :class="[barButton, dangerButton]"
                @click="recipeToDelete = recipe"
              >
                <i-lucide-trash-2 class="size-4" aria-hidden="true" />
                <span class="max-md:sr-only">Delete</span>
              </button>
              <button type="button" :class="[barButton, outlineButton, grow]" @click="cancel">
                Cancel
              </button>
              <template v-if="recipe.isDraft">
                <button type="submit" :disabled="saving" :class="[barButton, outlineButton, grow]">
                  {{ saving ? 'Saving...' : 'Save draft' }}
                </button>
                <button
                  type="button"
                  :disabled="saving"
                  :class="[barButton, filledButton, grow]"
                  @click="save(true)"
                >
                  {{ saving ? 'Saving...' : 'Publish' }}
                </button>
              </template>
              <button
                v-else
                type="submit"
                :disabled="saving"
                :class="[barButton, filledButton, grow]"
              >
                {{ saving ? 'Saving...' : 'Save changes' }}
              </button>
            </div>
          </div>
        </footer>
      </component>
      <!--opened by delete on the save bar. outside the form, so nothing in it can submit the recipe-->
      <delete-recipe-modal
        v-if="isEditing"
        :recipe="recipeToDelete"
        @close="recipeToDelete = null"
        @deleted="onDeleted"
      />
      <!--for anyone who has read to the end, so they don't have to go back up to the icon on the hero-->
      <div
        v-if="showComments && !commentsOpen"
        class="flex flex-col items-center gap-y-6 pb-8"
        :class="pagePadding"
      >
        <horizontalBorderDivider />
        <button
          ref="showCommentsButton"
          type="button"
          aria-controls="comments"
          aria-expanded="false"
          class="flex flex-row items-center justify-center gap-x-2 max-md:w-full"
          :class="[barButton, outlineButton]"
          @click="openFromEnd"
        >
          <i-lucide-message-circle class="size-4" aria-hidden="true" />
          Show comments
        </button>
      </div>
      <!--outside the recipe article so each comment is its own article. keyed so moving between recipes
      loads the new recipe's comments. fades in each time it's opened-->
      <commentSection
        v-if="showComments && recipe && commentsLoaded"
        v-show="commentsOpen"
        :key="recipe.id"
        :recipe-id="recipe.id"
        :recipe-owner-id="recipe.ownerId"
        class="transition-opacity duration-500 starting:opacity-0"
        :class="pagePadding"
        @close="closeFromComments"
      />
    </template>
  </layout>
</template>
