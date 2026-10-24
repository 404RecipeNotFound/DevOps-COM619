import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import AuthView from '../views/AuthView.vue'
import { CONFIG } from '../config/app.ts'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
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
  ],
})

//this allows us to manipulate page metadata, do not delete this - Harry [19/10/2026]
router.beforeEach((to, from) => {
  //this code ensures all pages are prefixed with the app name, it also finds any custom page title
  const pageTitle = to.meta.title ? (to.meta.title as string) : ''
  document.title = pageTitle ? CONFIG.appName + ' - ' + pageTitle : CONFIG.appName

  return true
})

export default router
