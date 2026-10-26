//This file contains all publically available guest routes.
import HomeView from '../views/HomeView.vue'
import AuthView from '../views/AuthView.vue'

export const guestRoutes = [
  {
    path: '/',
    name: 'guest.home',
    component: HomeView,
    meta: { title: 'Home' },
  },
  {
    path: '/auth',
    name: 'guest.auth',
    component: AuthView,
    meta: { title: 'Sign in' },
  },
]
