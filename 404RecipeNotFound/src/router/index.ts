import { createRouter, createWebHistory } from 'vue-router'
import { CONFIG } from '../config/app.ts'
import { guestRoutes } from './guest.routes'
import { recipeRoutes } from '@/router/recipe.routes.ts'
import { userRoutes } from './user.routes'
import { authGuard } from '@/auth/guard'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [...guestRoutes, ...recipeRoutes, ...userRoutes],
})

//authGuard sends anyone not signed in away from meta.requiresAuth routes
router.beforeEach((to) => {
  const pageTitle = to.meta.title ? (to.meta.title as string) : ''
  document.title = pageTitle ? `${CONFIG.appName} - ${pageTitle}` : CONFIG.appName

  return authGuard(to)
})

export default router
