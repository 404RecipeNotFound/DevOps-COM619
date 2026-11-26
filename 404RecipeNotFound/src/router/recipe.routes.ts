//This file contains all recipe realted routes routes.
//REQUIRES AUTHENTICATION
import type { RouteRecordRaw } from 'vue-router'
import RecipeView from '@/views/RecipeEditorView.vue'

export const recipeRoutes: RouteRecordRaw[] = [
  {
    //the editor with a blank recipe, which only gets stored when they press Save draft or Publish
    path: '/recipes/new',
    name: 'auth.recipe.new',
    component: RecipeView,
    props: { userUUID: '', recipeUUID: '', editing: true },
    meta: { title: 'New recipe' },
  },
  {
    path: '/recipes/user/:userUUID/recipe/:recipeUUID/view',
    name: 'auth.recipe.view',
    component: RecipeView,
    props: true,
    meta: { title: 'Recipe' },
  },
  {
    //same page, switched into edit mode - the view sends anyone who doesn't own the recipe back to the view route
    path: '/recipes/user/:userUUID/recipe/:recipeUUID/edit',
    name: 'auth.recipe.edit',
    component: RecipeView,
    props: (route) => ({ ...route.params, editing: true }),
    meta: { title: 'Edit recipe' },
  },
]
