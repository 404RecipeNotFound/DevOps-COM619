<script setup lang="ts">
import editableListItem from '@/components/recipes/edit/editable-list-item.vue'
import labelledInput from '@/components/forms/inputs/labelled-input.vue'
import actionButton from '@/components/buttons/action-button.vue'
import { useEditableList } from '@/composables/use-editable-list'
import { newIngredient } from '@/composables/use-recipe-form'
import { INGREDIENTS } from '@/data/ingredients'
import type { RecipeIngredient } from '@/services/recipe-service'

const ingredients = defineModel<RecipeIngredient[]>({ required: true })
const { add, update, remove, moveUp, moveDown } = useEditableList(ingredients)

const ingredientNames = INGREDIENTS.map((ingredient) => ingredient.name)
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
    <div class="flex flex-col gap-3 md:flex-row">
      <labelled-input
        class="md:w-36"
        label="Quantity"
        placeholder="e.g. 200g"
        :model-value="ingredient.quantity"
        @update:model-value="update(index, { quantity: $event })"
      />
      <labelled-input
        class="grow"
        label="Ingredient"
        placeholder="e.g. Caster Sugar"
        :suggestions="ingredientNames"
        :model-value="ingredient.name"
        @update:model-value="update(index, { name: $event })"
      />
    </div>
  </editable-list-item>
  <li class="flex">
    <action-button label="+ Add ingredient" @click="add(newIngredient())" />
  </li>
</template>
