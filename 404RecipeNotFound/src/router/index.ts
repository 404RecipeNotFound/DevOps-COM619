import { createRouter, createWebHistory } from 'vue-router'
import { CONFIG } from '../config/app.ts'
import { guestRoutes } from './guest.routes'
import { recipeRoutes } from '@/router/recipe.routes.ts'
import { userRoutes } from './user.routes'
import { useAuthStore } from '@/stores/auth'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [...guestRoutes, ...recipeRoutes, ...userRoutes],
})

//this allows us to manipulate page metadata, do not delete this - Harry [19/10/2026]
router.beforeEach((to, from) => {
  //this code ensures all pages are prefixed with the app name, it also finds any custom page title
  const pageTitle = to.meta.title ? (to.meta.title as string) : ''
  document.title = pageTitle ? CONFIG.appName + ' - ' + pageTitle : CONFIG.appName

  return true
})

//any route with meta.requiresAuth can only be seen when signed in, otherwise send them to the sign in page
router.beforeEach((to) => {
  if (to.meta.requiresAuth && !useAuthStore().isLoggedIn) return { name: 'guest.auth' }

  return true
})

export default router
