<script setup lang="ts">
import layout from '@/components/layouts/main-layout.vue'
import hero from '@/components/heros/recipe-hero.vue'
import textContainer from '@/components/containers/custom-description-container.vue'
import recipeMetaValue from '@/components/recipes/recipe-meta-value.vue'
</script>

<template>
  <layout>
    <template #content>
      <hero hero-text="My Recipe" />
      <!--Recipe details container-->
      <article class="flex flex-col w-full h-full overflow-scroll px-64 p-3 gap-y-3">
        <!--Recipe description-->
        <section>
          <textContainer class="min-h-32">
            Lorem ipsum dolor sit amet consectetur adipisicing elit. Dolore cupiditate adipisci
            dolorem rerum animi commodi eveniet fuga maxime quis ipsum itaque, voluptatum cumque rem
            dolorum vero eius mollitia? Accusantium, itaque? Lorem ipsum dolor sit amet, consectetur
            adipisicing elit. Dolorum consectetur ea sed repellendus est totam nihil dolor. Est
            laboriosam perspiciatis odit quisquam beatae, vitae id velit quasi nulla autem
            assumenda. Lorem ipsum dolor sit amet, consectetur adipisicing elit. Officiis distinctio
            recusandae odit laudantium quaerat voluptatem doloremque corrupti, necessitatibus fugit
            minima minus maxime repudiandae, rem aspernatur nostrum reprehenderit sapiente modi
            possimus? Lorem ipsum dolor sit amet consectetur adipisicing elit. Facere dignissimos
            saepe facilis dolore, mollitia ratione voluptatum quod sunt modi perspiciatis veniam
            quia blanditiis nobis quis rem qui eum dolores? Eaque. Lorem ipsum dolor sit, amet
            consectetur adipisicing elit. Ipsum id, nesciunt, esse commodi iste, libero dolore
            possimus quaerat maxime tempore corrupti veritatis eos provident. Facilis quis amet
            aperiam illum earum!Lorem Lorem ipsum dolor, sit amet consectetur adipisicing elit.
            Aperiam tempora explicabo impedit laborum veniam perferendis laudantium nam temporibus
            voluptate omnis sequi error exercitationem tenetur quam, blanditiis consectetur,
            deleniti, magni necessitatibus! Lorem ipsum dolor sit, amet consectetur adipisicing
            elit. Quae, suscipit accusamus minus asperiores error exercitationem rerum culpa
            dolorem, amet, expedita praesentium nemo temporibus eveniet qui? Non eum beatae
            distinctio excepturi.
          </textContainer>
        </section>
        <hr class="w-full text-(--colour-accents)" />
        <!--recipe metadata section-->
        <section class="flex flex-row w-full h-24 items-center justify-between">
          <recipeMetaValue meta-heading="Yield" value="8 Cookies" />
          <recipeMetaValue meta-heading="Prep" value="20" />
          <recipeMetaValue meta-heading="Cook" value="20" />
          <recipeMetaValue meta-heading="Total" value="40" />
        </section>
        <hr class="w-full text-(--colour-accents)" />
      </article>
    </template>
  </layout>
</template>
