<script setup lang="ts">
import layout from '@/components/layouts/main-layout.vue'
import hero from '@/components/heros/main-page-hero.vue'
import recipeTile from '@/components/tiles/recipes/recipe-tile.vue'
import headingText from '@/components/text/heading-text.vue'
</script>

<template>
  <layout>
    <template #content>
      <hero />
      <section class="flex flex-col py-6 px-12 gap-y-5">
        <div class="flex w-full grow font-heading text-(--colour-text)">
          <headingText
            headingText="Recipes"
            :headingNumber="2"
            class="text-2xl text-(--colour-text)"
          />
        </div>
        <recipeTile
          title="Danish Pastry"
          description="A delicious treat for the whole family"
          creator="Harvey Whyte"
          :favourites="5"
          :likes="14"
          :comments="2"
        />
      </section>
    </template>
  </layout>
</template>
