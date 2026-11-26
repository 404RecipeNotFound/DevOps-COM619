import type { Router, RouteLocationNormalizedLoaded } from 'vue-router'
import { clearSession } from './session'
import { logoutFromApi, USE_MOCK_AUTH } from './api'
import routerInstance from '@/router'

export const executeLogout = async (
  router?: Router,
  route?: RouteLocationNormalizedLoaded,
): Promise<void> => {
  if (!USE_MOCK_AUTH) {
    await logoutFromApi()
  }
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
