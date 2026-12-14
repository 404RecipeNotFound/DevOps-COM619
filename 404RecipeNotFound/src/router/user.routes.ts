//This file contains all routes that need the user to be signed in.
//requiresAuth is checked in router/index.ts, anyone not signed in is sent to the sign in page.
import ProfileView from '../views/ProfileView.vue'
import MyRecipesView from '../views/MyRecipesView.vue'
import MyStatsView from '../views/MyStatsView.vue'

export const userRoutes = [
  {
    path: '/profile',
    name: 'user.profile',
    component: ProfileView,
    meta: { title: 'Profile', requiresAuth: true },
  },
  {
    path: '/profile/recipes',
    name: 'user.recipes',
    component: MyRecipesView,
    meta: { title: 'My recipes', requiresAuth: true },
  },
  {
    path: '/profile/stats',
    name: 'user.stats',
    component: MyStatsView,
    meta: { title: 'My stats', requiresAuth: true },
  },
]
