//This file contains all publically available guest routes.
import type { RouteRecordRaw } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import AuthView from '../views/AuthView.vue'
import RecipeView from '../views/RecipeView.vue'
import PrivacyPolicy from '@/views/PrivacyPolicy.vue'
import TermsOfUse from '@/views/TermsOfUse.vue'
import OnlineSafety from '@/views/OnlineSafety.vue'
import IllegalContentRiskAssessment from '@/views/IllegalContentRiskAssessment.vue'
import ChildrensAccessAssessment from '@/views/ChildrensAccessAssessment.vue'
import ChildrensRiskAssessment from '@/views/ChildrensRiskAssessment.vue'

export const guestRoutes: RouteRecordRaw[] = [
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
    meta: { title: 'Sign in', guestOnly: true },
  },
  {
    //guests see recipes as tiles on the home page, but opening one needs an account: the guard sends them to
    //sign in and brings them back here afterwards, the same as liking, favouriting or commenting does.
    //the backend only serves the full recipe and its comments to signed in users
    path: '/recipes/:recipeId',
    name: 'guest.recipe',
    component: RecipeView,
    props: true,
    meta: { title: 'Recipe', requiresAuth: true },
  },
  {
    path: '/policies/privacy-policy',
    name: 'guest.privacy-policy',
    component: PrivacyPolicy,
    props: true,
    meta: { title: 'Privacy Policy' },
  },
  {
    path: '/policies/terms-of-use',
    name: 'guest.terms-of-use',
    component: TermsOfUse,
    props: true,
    meta: { title: 'Terms of Use' },
  },
  //Online Safety Act assessments, public like the policies
  {
    path: '/policies/online-safety',
    name: 'guest.online-safety',
    component: OnlineSafety,
    meta: { title: 'Online Safety' },
  },
  {
    path: '/policies/illegal-content-risk-assessment',
    name: 'guest.illegal-content-risk-assessment',
    component: IllegalContentRiskAssessment,
    meta: { title: 'Illegal Content Risk Assessment' },
  },
  {
    path: '/policies/childrens-access-assessment',
    name: 'guest.childrens-access-assessment',
    component: ChildrensAccessAssessment,
    meta: { title: "Children's Access Assessment" },
  },
  {
    path: '/policies/childrens-risk-assessment',
    name: 'guest.childrens-risk-assessment',
    component: ChildrensRiskAssessment,
    meta: { title: "Children's Risk Assessment" },
  },
]
