<script setup lang="ts">
import { computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { useRoute, useRouter, onBeforeRouteLeave } from 'vue-router'
import layout from '@/components/layouts/main-layout.vue'
import hero from '@/components/heros/recipe-hero.vue'
import textContainer from '@/components/containers/custom-description-container.vue'
import recipeMetaValue from '@/components/recipes/recipe-meta-value.vue'
import NavButton from '@/components/buttons/nav-button.vue'
import horizontalBorderDivider from '@/components/dividers/horizontal-border-divider.vue'
import recipeDetailedMetaValue from '@/components/recipes/recipe-detailed-meta-value.vue'
import recipeMetaValueContainer from '@/components/recipes/recipe-section-details-container.vue'
import recipeGallery from '@/components/recipes/recipe-gallery.vue'
import recipeIngredientsEditor from '@/components/recipes/edit/recipe-ingredients-editor.vue'
import recipeInstructionsEditor from '@/components/recipes/edit/recipe-instructions-editor.vue'
import recipeGalleryEditor from '@/components/recipes/edit/recipe-gallery-editor.vue'
import labelledInput from '@/components/forms/inputs/labelled-input.vue'
import labelledTextarea from '@/components/forms/inputs/labelled-textarea.vue'
import formError from '@/components/forms/alerts/form-error.vue'
import formSubmitButton from '@/components/forms/buttons/form-submit-button.vue'
import { useRecipe } from '@/composables/use-recipe'
import { useRecipeForm } from '@/composables/use-recipe-form'

const props = withDefaults(
  defineProps<{
    userUUID: string
    recipeUUID: string
    //set by the auth.recipe.edit route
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

const {
  recipe,
  loading,
  error: loadError,
  isOwner,
} = useRecipe(
  () => props.userUUID,
  () => props.recipeUUID,
)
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

const viewRoute = computed(() => ({
  name: 'auth.recipe.view',
  params: route.params,
  query: { section: currentSection.value },
}))

const heroText = computed(
  () => (isEditing.value ? draft.value.title : recipe.value?.title) || 'Recipe',
)
const minutes = (value: number) => `${value} mins`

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

const save = async () => {
  if (await submit()) router.push(viewRoute.value)
}

//ask before throwing away unsaved changes, whether that's cancel, a link or the back button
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
      <hero :hero-text="heroText" />
      <p v-if="loading && !recipe" class="px-64 p-3 font-body text-sm text-(--colour-text-muted)">
        Loading recipe...
      </p>
      <form-error v-else-if="loadError" :error="loadError" class="px-64 p-3" />
      <!--Recipe details container, a form while the owner is editing-->
      <component
        :is="isEditing ? 'form' : 'article'"
        v-else-if="recipe"
        class="flex flex-col w-full h-full overflow-scroll px-64 p-3 gap-y-3"
        :novalidate="isEditing || undefined"
        @submit.prevent="save"
      >
        <p
          v-if="success && !isEditing"
          role="status"
          class="font-body text-xs text-green-700 dark:text-green-400"
        >
          {{ success }}
        </p>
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
        <section
          v-if="isEditing"
          class="flex flex-col gap-3 w-full h-auto py-2 md:flex-row md:items-end"
        >
          <labelled-input
            v-model="draft.yield"
            class="grow"
            label="Yield"
            placeholder="e.g. 8 cookies"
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
          <nav class="flex flex-row w-full h-16 items-end justify-start gap-x-3">
            <NavButton label="Instructions" :query="{ section: 'instructions' }" />
            <NavButton label="Ingredients" :query="{ section: 'ingrediants' }" />
            <NavButton label="Gallery" :query="{ section: 'gallery' }" />
            <NavButton
              v-if="isOwner && !editing"
              class="ml-auto"
              label="Edit recipe"
              route-name="auth.recipe.edit"
              :query="{ section: currentSection }"
            />
          </nav>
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
        <!--save bar, sits on top on mobile and to the right on desktop like the profile form-->
        <footer
          v-if="isEditing"
          class="flex flex-col gap-3 pt-5 border-t border-(--colour-header-border)"
        >
          <form-error :error="error" />
          <div class="flex flex-col-reverse gap-3 md:flex-row md:justify-end md:items-center">
            <NavButton
              label="Cancel"
              route-name="auth.recipe.view"
              :query="{ section: currentSection }"
            />
            <form-submit-button label="Save changes" loading-label="Saving..." :loading="saving" />
          </div>
        </footer>
      </component>
    </template>
  </layout>
</template>
