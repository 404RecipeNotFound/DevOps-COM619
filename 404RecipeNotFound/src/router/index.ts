import { createRouter, createWebHistory } from 'vue-router'
import { CONFIG } from '../config/app.ts'
import { guestRoutes } from './guest.routes'
import { recipeRoutes } from '@/router/recipe.routes.ts'
import { userRoutes } from './user.routes'
import { errorRoutes } from './error.routes'
import { authGuard } from '@/auth/guard'
import { restoreSession } from '@/auth/session'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  //errorRoutes go last, its catch all 404 only matches URLs none of the others do
  routes: [...guestRoutes, ...recipeRoutes, ...userRoutes, ...errorRoutes],
  //links with a hash (like a recipe's #comments) jump to that part of the page, otherwise start at the top.
  //staying on the same page (e.g. switching a recipe's Instructions/Ingredients tabs) keeps the scroll position.
  //a hash whose element hasn't loaded yet is left to the page (RecipeView scrolls to #comments once it appears)
  scrollBehavior: (to, from, savedPosition) => {
    if (savedPosition) return savedPosition
    const target = to.hash && document.getElementById(to.hash.slice(1))
    //the router ignores scroll-margin, so pass it on to stop the sticky header covering the target
    if (target)
      return { el: target, top: Number.parseFloat(getComputedStyle(target).scrollMarginTop) || 0 }
    if (to.path === from.path) return false
    return { top: 0 }
  },
})

//authGuard sends anyone not signed in away from meta.requiresAuth routes.
//the first navigation waits for GET /recipe/me, as the auth cookie is the only record of who's signed in
router.beforeEach(async (to) => {
  await restoreSession()

  const pageTitle = to.meta.title ? (to.meta.title as string) : ''
  document.title = pageTitle ? `${CONFIG.appName} - ${pageTitle}` : CONFIG.appName

  return authGuard(to)
})

export default router
