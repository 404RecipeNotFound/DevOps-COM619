import type { RouteLocationNormalized, RouteLocationRaw } from 'vue-router'
import { isLoggedIn, restoreSession } from './session'

export const authGuard = async (
  to: RouteLocationNormalized,
): Promise<RouteLocationRaw | boolean> => {
  try {
    await restoreSession()
  } catch (error) {
    console.error('Could not restore the browser authentication session.', error)
  }

  const requiresAuth =
    to.matched.some((record) => record.meta?.requiresAuth) ||
    to.name?.toString().startsWith('auth.')

  if (requiresAuth && !isLoggedIn.value) {
    return {
      name: 'guest.auth',
      query: { redirect: to.fullPath },
    }
  }

  const isGuestOnly =
    to.matched.some((record) => record.meta?.guestOnly) ||
    to.name === 'guest.auth'

  if (isGuestOnly && isLoggedIn.value) {
    return { name: 'guest.home' }
  }

  return true
}
