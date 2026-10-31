//This file contains all recipe realted routes routes.
//REQUIRES AUTHENTICATION
import RecipeView from '@/views/RecipeEditorView.vue'

export const recipeRoutes = [
  {
    path: '/recipes/user/:userUUID/recipe/:recipeUUID/view',
    name: 'auth.recipe.view',
    component: RecipeView,
    props: true,
  },
]
