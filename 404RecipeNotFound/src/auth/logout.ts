import type { Router, RouteLocationNormalizedLoaded } from 'vue-router'
import { clearSession } from './session'
import { logout } from './api'
import routerInstance from '@/router'

export const executeLogout = async (
  router?: Router,
  route?: RouteLocationNormalizedLoaded,
): Promise<void> => {
  //POST /recipe/logout expires the cookie. If that fails the page still signs out, the cookie just lives on
  //until it expires by itself
  await logout().catch(() => {})
  clearSession()

  const activeRouter = router ?? routerInstance
  const activeRoute = route ?? routerInstance.currentRoute.value

  const requiresAuth =
    activeRoute?.matched?.some((record) => record.meta?.requiresAuth) ||
    activeRoute?.name?.toString().startsWith('auth.')

  if (requiresAuth) {
    await activeRouter.push({ name: 'guest.home' })
  }
}
