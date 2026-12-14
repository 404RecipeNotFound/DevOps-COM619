<script setup lang="ts">
import { computed, ref } from 'vue'
import editableListItem from '@/components/recipes/edit/editable-list-item.vue'
import labelledInput from '@/components/forms/inputs/labelled-input.vue'
import actionButton from '@/components/buttons/action-button.vue'
import ingredientPickerModal from '@/components/recipes/edit/ingredient-picker-modal.vue'
import { useEditableList } from '@/composables/use-editable-list'
import { newIngredient } from '@/composables/use-recipe-form'
import { MEASUREMENT_MAX_LENGTH, type RecipeIngredient } from '@/services/recipe-service'
import type { CatalogueIngredient } from '@/data/ingredients'

const ingredients = defineModel<RecipeIngredient[]>({ required: true })
const { add, update, remove, moveUp, moveDown } = useEditableList(ingredients)

//ingredients are picked from the catalogue in a modal, the row then only needs a quantity
const picking = ref(false)
const taken = computed(() => ingredients.value.map((ingredient) => ingredient.ingredientId))

const addIngredient = (ingredient: CatalogueIngredient) => {
  add(newIngredient(ingredient.uuid, ingredient.name))
  picking.value = false
}
</script>

<template>
  <p v-if="!ingredients.length" class="font-body text-sm text-(--colour-text-muted)">
    No ingredients yet.
  </p>
  <editable-list-item
    v-for="(ingredient, index) in ingredients"
    :key="ingredient.id"
    :meta="index + 1"
    :label="ingredient.name || `ingredient ${index + 1}`"
    :is-first="index === 0"
    :is-last="index === ingredients.length - 1"
    @move-up="moveUp(index)"
    @move-down="moveDown(index)"
    @remove="remove(index)"
  >
    <div class="flex flex-col gap-3 md:flex-row md:items-end">
      <labelled-input
        class="md:w-36"
        label="Quantity"
        placeholder="e.g. 200g"
        :maxlength="MEASUREMENT_MAX_LENGTH"
        :model-value="ingredient.quantity"
        @update:model-value="update(index, { quantity: $event })"
      />
      <div class="flex flex-col grow gap-y-1.5">
        <span class="auth-label">Ingredient</span>
        <span class="auth-input flex items-center">{{ ingredient.name }}</span>
      </div>
    </div>
  </editable-list-item>
  <li class="flex">
    <action-button label="+ Add ingredient" @click="picking = true" />
  </li>
  <ingredient-picker-modal
    :open="picking"
    :taken="taken"
    @pick="addIngredient"
    @close="picking = false"
  />
</template>
