//This file contains all routes that need the user to be signed in.
//requiresAuth is checked in router/index.ts, anyone not signed in is sent to the sign in page.
import ProfileView from '../views/ProfileView.vue'

export const userRoutes = [
  {
    path: '/profile',
    name: 'user.profile',
    component: ProfileView,
    meta: { title: 'Profile', requiresAuth: true },
  },
]
