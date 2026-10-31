import { createRouter, createWebHistory } from 'vue-router'
import { CONFIG } from '../config/app.ts'
import { guestRoutes } from './guest.routes'
import { recipeRoutes } from '@/router/recipe.routes.ts'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [...guestRoutes, ...recipeRoutes],
})

//this allows us to manipulate page metadata, do not delete this - Harry [19/10/2026]
router.beforeEach((to, from) => {
  //this code ensures all pages are prefixed with the app name, it also finds any custom page title
  const pageTitle = to.meta.title ? (to.meta.title as string) : ''
  document.title = pageTitle ? CONFIG.appName + ' - ' + pageTitle : CONFIG.appName

  return true
})

export default router
