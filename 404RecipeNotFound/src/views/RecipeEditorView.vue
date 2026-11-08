<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import layout from '@/components/layouts/main-layout.vue'
import hero from '@/components/heros/recipe-hero.vue'
import textContainer from '@/components/containers/custom-description-container.vue'
import recipeMetaValue from '@/components/recipes/recipe-meta-value.vue'
import NavButton from '@/components/buttons/nav-button.vue'
import horizontalBorderDivider from '@/components/dividers/horizontal-border-divider.vue'
import recipeDetailedMetaValue from '@/components/recipes/recipe-detailed-meta-value.vue'
import recipeMetaValueContainer from '@/components/recipes/recipe-section-details-container.vue'

const route = useRoute()

// Read the 'section' query param, defaulting to 'instructions' if not present
const currentSection = computed(() => {
  return (route.query.section as string) || 'instructions'
})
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
        <horizontalBorderDivider />
        <!--recipe metadata section-->
        <section class="flex flex-row w-full h-auto py-2 items-center justify-between">
          <recipeMetaValue meta-heading="Yield" value="8 Cookies" />
          <recipeMetaValue meta-heading="Prep" value="20" />
          <recipeMetaValue meta-heading="Cook" value="20" />
          <recipeMetaValue meta-heading="Total" value="40" />
        </section>
        <horizontalBorderDivider />
        <section class="flex flex-col w-full h-grow items-center justify-between">
          <nav class="flex flex-row w-full h-16 items-end justify-start gap-x-3">
            <NavButton label="Instructions" :query="{ section: 'instructions' }" />
            <NavButton label="Ingrediants" :query="{ section: 'ingrediants' }" />
            <NavButton label="Gallery" :query="{ section: 'gallery' }" />
          </nav>
          <horizontalBorderDivider />
          <div class="flex flex-col">
            <recipeMetaValueContainer
              header="Let's get baking!"
              helper="Here are the ordered instructions for our recipe"
              v-if="currentSection == 'instructions'"
            >
              <recipeDetailedMetaValue
                meta="1"
                header="hdsashd"
                body="Lorem ipsum dolor sit amet consectetur adipisicing elit. Dolore cupiditate adipisci
            dolorem rerum animi commodi eveniet fuga maxime quis ipsum itaque, voluptatum cumque rem
            dolorum vero eius mollitia? Accusantium, itaque? Lorem ipsum dolor sit amet, consectetur
            adipisicing elit. Dolorum consectetur ea sed repellendus est totam nihil dolor. Est"
              />
              <recipeDetailedMetaValue
                meta="2"
                header="hdsashd"
                body="Lorem ipsum dolor sit amet consectetur adipisicing elit. Dolore cupiditate adipisci
            dolorem rerum animi commodi eveniet fuga maxime quis ipsum itaque, voluptatum cumque rem
            dolorum vero eius mollitia? Accusantium, itaque? Lorem ipsum dolor sit amet, consectetur
            adipisicing elit. Dolorum consectetur ea sed repellendus est totam nihil dolor. Est"
              />
              <recipeDetailedMetaValue
                meta="3"
                header="hdsashd"
                body="Lorem ipsum dolor sit amet consectetur adipisicing elit. Dolore cupiditate adipisci
            dolorem rerum animi commodi eveniet fuga maxime quis ipsum itaque, voluptatum cumque rem
            dolorum vero eius mollitia? Accusantium, itaque? Lorem ipsum dolor sit amet, consectetur
            adipisicing elit. Dolorum consectetur ea sed repellendus est totam nihil dolor. Est"
              />
            </recipeMetaValueContainer>
            <recipeMetaValueContainer
              header="What you'll need!"
              helper="Here are the ingrediants this recipe requires."
              v-else-if="currentSection == 'ingrediants'"
            >
              <recipeDetailedMetaValue
                meta="1"
                header="hdsashd"
                body="Lorem ipsum dolor sit amet consectetur adipisicing elit. Dolore cupiditate adipisci
            dolorem rerum animi commodi eveniet fuga maxime quis ipsum itaque, voluptatum cumque rem
            dolorum vero eius mollitia? Accusantium, itaque? Lorem ipsum dolor sit amet, consectetur
            adipisicing elit. Dolorum consectetur ea sed repellendus est totam nihil dolor. Est"
              />
              <recipeDetailedMetaValue
                meta="2"
                header="hdsashd"
                body="Lorem ipsum dolor sit amet consectetur adipisicing elit. Dolore cupiditate adipisci
            dolorem rerum animi commodi eveniet fuga maxime quis ipsum itaque, voluptatum cumque rem
            dolorum vero eius mollitia? Accusantium, itaque? Lorem ipsum dolor sit amet, consectetur
            adipisicing elit. Dolorum consectetur ea sed repellendus est totam nihil dolor. Est"
              />
              <recipeDetailedMetaValue
                meta="3"
                header="hdsashd"
                body="Lorem ipsum dolor sit amet consectetur adipisicing elit. Dolore cupiditate adipisci
            dolorem rerum animi commodi eveniet fuga maxime quis ipsum itaque, voluptatum cumque rem
            dolorum vero eius mollitia? Accusantium, itaque? Lorem ipsum dolor sit amet, consectetur
            adipisicing elit. Dolorum consectetur ea sed repellendus est totam nihil dolor. Est"
              />
            </recipeMetaValueContainer>
            <div v-else-if="currentSection == 'gallery'">gallery</div>
            <div v-else>No data available</div>
          </div>
        </section>
      </article>
    </template>
  </layout>
</template>
