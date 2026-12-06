import { describe, it, expect, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createRouter, createWebHistory } from 'vue-router'
import MainHeader from '@/components/headers/main-header.vue'
import { setSession, clearSession, isLoggedIn } from '@/auth'
import { testUser } from '@/testing/use-fake-backend'
import i18n from '@/lang/i18n'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'guest.home', component: { template: '<div>Home</div>' } },
    { path: '/auth', name: 'guest.auth', component: { template: '<div>Auth</div>' } },
    //the signed in dropdown links to these
    { path: '/profile', name: 'user.profile', component: { template: '<div />' } },
    { path: '/profile/recipes', name: 'user.recipes', component: { template: '<div />' } },
    { path: '/profile/stats', name: 'user.stats', component: { template: '<div />' } },
    {
      path: '/protected',
      name: 'auth.recipe.view',
      component: { template: '<div>Protected</div>' },
      meta: { requiresAuth: true },
    },
  ],
})

describe('MainHeader component', () => {
  beforeEach(async () => {
    setActivePinia(createPinia())
    clearSession()
    await router.push('/')
  })

  it('renders "Sign in" button when user is logged out', () => {
    const wrapper = mount(MainHeader, {
      global: {
        plugins: [router, i18n],
      },
    })

    expect(wrapper.text()).toContain('Sign in')
    expect(wrapper.text()).not.toContain('Sign out')
  })

  it('renders user details and "Sign out" button when user is logged in', async () => {
    setSession(testUser({ name: 'Chef John' }))

    const wrapper = mount(MainHeader, {
      global: {
        plugins: [router, i18n],
      },
    })

    expect(wrapper.text()).toContain('Chef John')
    //sign out is in the badge's dropdown
    await wrapper.find('button').trigger('click')
    expect(wrapper.text()).toContain('Sign out')
    expect(wrapper.text()).not.toContain('Sign in')
  })

  it('logs out and redirects when "Sign out" is clicked from a protected route', async () => {
    setSession(testUser({ name: 'Chef John' }))

    await router.push('/protected')

    const wrapper = mount(MainHeader, {
      global: {
        plugins: [router, i18n],
      },
    })

    await wrapper.find('button').trigger('click')
    const signOutBtn = wrapper.findAll('button').find((btn) => btn.text() === 'Sign out')
    expect(signOutBtn).toBeDefined()

    await signOutBtn!.trigger('click')
    await flushPromises()

    expect(isLoggedIn.value).toBe(false)
    expect(router.currentRoute.value.name).toBe('guest.home')
  })
})
