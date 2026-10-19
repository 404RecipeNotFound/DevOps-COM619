import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'

const siteName = "404RecipeNotFound"

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: HomeView,
      meta: { title: siteName + ' - Home' }
    },
  ],
})

//this allows us to manipulate page metadata, do not delete this - Harry [19/10/2026]
router.beforeEach((to, from, next) => {
  document.title = to.meta.title || siteName
  next()
})

export default router
