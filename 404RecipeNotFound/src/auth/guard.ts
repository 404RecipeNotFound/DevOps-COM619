import type { RouteLocationNormalized, RouteLocationRaw } from 'vue-router'
import { isLoggedIn } from './session'

export const authGuard = (
  to: RouteLocationNormalized,
): RouteLocationRaw | boolean => {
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
