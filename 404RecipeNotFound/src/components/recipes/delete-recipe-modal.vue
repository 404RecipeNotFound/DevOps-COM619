<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import confirmModal from '@/components/modals/confirm-modal.vue'
import { deleteRecipe, type Recipe } from '@/services/recipe-service'

export type DeletableRecipe = Pick<Recipe, 'id' | 'title'>

//asks before deleting one of the user's own recipes, then deletes it. Used on My recipes and in the editor.
//open while recipe is set: the parent clears it on close, and on deleted takes the recipe off the page
const props = defineProps<{
  recipe: DeletableRecipe | null
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'deleted', recipe: DeletableRecipe): void
}>()

const deleting = ref(false)
const error = ref('')

const title = computed(() => props.recipe?.title || 'Untitled recipe')

//a failed attempt on one recipe shouldn't still be showing when the next is opened
watch(
  () => props.recipe,
  () => (error.value = ''),
)

const confirm = async () => {
  const recipe = props.recipe
  if (!recipe) return
  deleting.value = true
  error.value = ''
  try {
    await deleteRecipe(recipe.id)
    emit('deleted', recipe)
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Something went wrong, please try again.'
  } finally {
    deleting.value = false
  }
}
</script>

<template>
  <confirm-modal
    :open="!!recipe"
    title="Delete this recipe?"
    confirm-label="Delete recipe"
    busy-label="Deleting..."
    cancel-label="Keep it"
    variant="danger"
    :busy="deleting"
    :error="error"
    @confirm="confirm"
    @cancel="emit('close')"
  >
    <p>
      <span class="font-semibold">{{ title }}</span> will be deleted for good, along with its
      photos, comments and likes.
    </p>
    <p class="mt-1.5 text-xs text-(--colour-text-muted)">This can't be undone.</p>
  </confirm-modal>
</template>
