//This file contains the recipe routes that need the user to be signed in (anything named auth.* does).
//Reading a recipe is open to everyone, that's guest.recipe (/recipes/:recipeId) in guest.routes.ts
import type { RouteRecordRaw } from 'vue-router'
import RecipeView from '@/views/RecipeView.vue'

export const recipeRoutes: RouteRecordRaw[] = [
  {
    //the editor with a blank recipe, which only gets stored when they press Save draft or Publish.
    //a fixed segment beats a param, so this wins over /recipes/:recipeId
    path: '/recipes/new',
    name: 'auth.recipe.new',
    component: RecipeView,
    props: { recipeId: '', editing: true },
    meta: { title: 'New recipe' },
  },
  {
    //the recipe page switched into edit mode - anyone who doesn't own the recipe is sent back to guest.recipe
    path: '/recipes/:recipeId/edit',
    name: 'auth.recipe.edit',
    component: RecipeView,
    props: (route) => ({ recipeId: route.params.recipeId, editing: true }),
    meta: { title: 'Edit recipe' },
  },
]
