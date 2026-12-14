import type { Router, RouteLocationNormalizedLoaded } from 'vue-router'
import { clearSession } from './session'
import routerInstance from '@/router'

export const executeLogout = async (
  router?: Router,
  route?: RouteLocationNormalizedLoaded,
): Promise<void> => {
  //the backend has no logout endpoint and a JWT can't be revoked, so signing out forgets the token. It stays
  //valid server side until it expires (APP_JWT_EXPIRATION, an hour by default)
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
