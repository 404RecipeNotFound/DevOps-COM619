<script setup lang="ts">
import editableListItem from '@/components/recipes/edit/editable-list-item.vue'
import labelledInput from '@/components/forms/inputs/labelled-input.vue'
import labelledTextarea from '@/components/forms/inputs/labelled-textarea.vue'
import actionButton from '@/components/buttons/action-button.vue'
import { useEditableList } from '@/composables/use-editable-list'
import { newInstruction } from '@/composables/use-recipe-form'
import type { RecipeInstruction } from '@/services/recipe-service'

const instructions = defineModel<RecipeInstruction[]>({ required: true })
const { add, update, remove, moveUp, moveDown } = useEditableList(instructions)
</script>

<template>
  <p v-if="!instructions.length" class="font-body text-sm text-(--colour-text-muted)">
    No steps yet.
  </p>
  <editable-list-item
    v-for="(step, index) in instructions"
    :key="step.id"
    :meta="index + 1"
    :label="step.title || `step ${index + 1}`"
    :is-first="index === 0"
    :is-last="index === instructions.length - 1"
    @move-up="moveUp(index)"
    @move-down="moveDown(index)"
    @remove="remove(index)"
  >
    <labelled-input
      label="Step title"
      placeholder="e.g. Brown the butter"
      hint="Optional, a few words to sum up the step."
      :model-value="step.title"
      @update:model-value="update(index, { title: $event })"
    />
    <labelled-textarea
      label="Instructions"
      placeholder="What should the cook do?"
      :rows="3"
      :model-value="step.body"
      @update:model-value="update(index, { body: $event })"
    />
  </editable-list-item>
  <li class="flex">
    <action-button label="+ Add step" @click="add(newInstruction())" />
  </li>
</template>
