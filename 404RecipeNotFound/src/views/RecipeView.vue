<script setup lang="ts">
import layout from '@/components/layouts/main-layout.vue'
import headingText from '@/components/text/heading-text.vue'
import commentSection from '@/components/comments/comment-section.vue'

defineProps<{
  recipeId: string
}>()
</script>

<template>
  <layout>
    <template #content>
      <div class="flex flex-col w-full max-w-3xl mx-auto py-6 px-3 md:px-12 gap-y-8">
        <!-- TODO: the recipe details (hero, description, ingredients...) are being built on feature/recipe-form, they go here -->
        <headingText heading-text="Recipe" class="text-4xl text-(--colour-accents)" />

        <!-- keyed so moving between recipes loads the new recipe's comments -->
        <commentSection :key="recipeId" :recipe-id="recipeId" />
      </div>
    </template>
  </layout>
</template>
