<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { RouterLink } from 'vue-router'
import layout from '@/components/layouts/account-layout.vue'
import headingText from '@/components/text/heading-text.vue'
import formError from '@/components/forms/alerts/form-error.vue'
import myRecipeRow from '@/components/recipes/my-recipe-row.vue'
import deleteRecipeModal, {
  type DeletableRecipe,
} from '@/components/recipes/delete-recipe-modal.vue'
import successBanner from '@/components/forms/alerts/success-banner.vue'
import { useMyRecipes } from '@/composables/use-my-recipes'

const { recipes, loading, error, remove } = useMyRecipes()

//the recipe the delete modal is asking about, null while it's closed
const recipeToDelete = ref<DeletableRecipe | null>(null)
const success = ref('')

const deletedMessage = (title: string) => `"${title || 'Untitled recipe'}" has been deleted.`

const onDeleted = (recipe: DeletableRecipe) => {
  recipeToDelete.value = null
  remove(recipe.id)
  success.value = deletedMessage(recipe.title)
}

//deleting from the editor brings the user here, with the recipe's title in the history entry's state.
//it's cleared once shown, so refreshing or coming back to this entry doesn't say it again
onMounted(() => {
  const { deletedRecipe, ...state } = window.history.state ?? {}
  if (typeof deletedRecipe !== 'string') return
  success.value = deletedMessage(deletedRecipe)
  window.history.replaceState(state, '')
})
</script>

<template>
  <layout sidebar-note="Everything you've written, drafts included. Only you can see your drafts.">
    <template #content>
      <success-banner v-model="success" />
      <delete-recipe-modal
        :recipe="recipeToDelete"
        @close="recipeToDelete = null"
        @deleted="onDeleted"
      />
      <div class="flex flex-col w-full">
        <div class="flex flex-col gap-3 mb-6 md:flex-row md:items-end md:justify-between">
          <div class="flex flex-col">
            <heading-text heading-text="My recipes" class="text-4xl text-(--colour-accents) mb-2" />
            <p class="font-body text-xs text-(--colour-text-muted)">
              Start a new recipe, or pick up where you left off.
            </p>
          </div>
          <!--opens a blank editor, nothing is saved until they press Save draft or Publish-->
          <RouterLink
            :to="{ name: 'auth.recipe.new' }"
            class="flex flex-row items-center justify-center gap-x-1.5 py-2.5 px-4 rounded-lg bg-(--colour-accents) text-(--accent-text-colour) font-body text-xs hover:cursor-pointer"
          >
            <i-lucide-plus class="size-4" />
            New recipe
          </RouterLink>
        </div>

        <form-error :error="error" class="mb-4" />

        <p v-if="loading && !recipes.length" class="font-body text-sm text-(--colour-text-muted)">
          Loading your recipes...
        </p>
        <p
          v-else-if="!recipes.length"
          class="rounded-xl border border-dashed border-(--colour-header-border) px-4 py-8 text-center font-body text-sm text-(--colour-text-muted)"
        >
          You haven't written any recipes yet. Hit "New recipe" to get started.
        </p>
        <ul v-else class="flex flex-col gap-y-3" aria-label="Your recipes">
          <my-recipe-row
            v-for="recipe in recipes"
            :key="recipe.id"
            :recipe="recipe"
            @delete="recipeToDelete = $event"
          />
        </ul>
      </div>
    </template>
  </layout>
</template>
