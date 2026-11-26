import { createRouter, createWebHistory } from 'vue-router'
import { CONFIG } from '../config/app.ts'
import { guestRoutes } from './guest.routes'
import { userRoutes } from './user.routes'
import { authGuard } from '@/auth/guard'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [...guestRoutes, ...userRoutes],
  //links with a hash (like a recipe's #comments) jump to that part of the page, otherwise start at the top
  scrollBehavior: (to, _from, savedPosition) =>
    savedPosition ?? (to.hash ? { el: to.hash } : { top: 0 }),
})

//authGuard sends anyone not signed in away from meta.requiresAuth routes
router.beforeEach((to) => {
  const pageTitle = to.meta.title ? (to.meta.title as string) : ''
  document.title = pageTitle ? `${CONFIG.appName} - ${pageTitle}` : CONFIG.appName

  return authGuard(to)
})

export default router
