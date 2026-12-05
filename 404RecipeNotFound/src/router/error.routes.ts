//This file contains the error pages. They're open to everyone, signed in or not.
//The catch all has to stay the last route in router/index.ts so it only matches URLs nothing else does.
import type { RouteRecordRaw } from 'vue-router'
import ErrorView from '@/views/ErrorView.vue'

export const errorRoutes: RouteRecordRaw[] = [
  {
    //send someone here when a page exists but they aren't allowed to see it
    path: '/forbidden',
    name: 'error.forbidden',
    component: ErrorView,
    props: { status: 403 },
    meta: { title: 'Forbidden' },
  },
  {
    //any URL that doesn't match another route. The address bar keeps what they typed
    path: '/:pathMatch(.*)*',
    name: 'error.not-found',
    component: ErrorView,
    props: { status: 404 },
    meta: { title: 'Recipe not found' },
  },
]
