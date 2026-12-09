//This file contains all publically available guest routes.
import type { RouteRecordRaw } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import AuthView from '../views/AuthView.vue'
import RecipeView from '../views/RecipeView.vue'
import PrivacyPolicy from '@/views/PrivacyPolicy.vue'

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
    //anyone can read a recipe and its comments, signing in is only needed to comment
    path: '/recipes/:recipeId',
    name: 'guest.recipe',
    component: RecipeView,
    props: true,
    meta: { title: 'Recipe' },
  },
  {
    path: '/privacy-policy',
    name: 'guest.privacy-policy',
    component: PrivacyPolicy,
    props: true,
    meta: { title: 'Privacy Policy' },
  },
]
