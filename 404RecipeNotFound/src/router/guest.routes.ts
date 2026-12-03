//This file contains all publically available guest routes.
import type { RouteRecordRaw } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import AuthView from '../views/AuthView.vue'
import RecipeView from '../views/RecipeView.vue'

export const guestRoutes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'guest.home',
    component: HomeView,
    meta: { title: 'Home' },
  },
  {
    path: '/auth',
    name: 'guest.auth',
    component: AuthView,
    meta: { title: 'Sign in', guestOnly: true },
  },
  {
    //GitHub sends people back here after they sign in, must match the OAuth app's callback URL
    //not named auth.* because the guard treats those routes as needing a signed in user
    path: '/auth/github/callback',
    name: 'guest.github-callback',
    component: () => import('../views/GithubCallbackView.vue'),
    meta: { title: 'Signing in' },
  },
  {
    //anyone can read a recipe and its comments, signing in is only needed to comment
    path: '/recipes/:recipeId',
    name: 'guest.recipe',
    component: RecipeView,
    props: true,
    meta: { title: 'Recipe' },
  },
]
