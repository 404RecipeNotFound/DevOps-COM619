import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import App from '@/App.vue'
import router from '@/router'
import i18n from '@/lang/i18n'

//mounts the whole app on the real router at `path`, for page level tests. Seed the fake backend and sign in
//(see use-fake-backend.ts) before calling it. Call wrapper.unmount() in afterEach
export const renderApp = async (path: string) => {
  const pinia = createPinia()
  setActivePinia(pinia)
  await router.push(path)
  const wrapper = mount(App, {
    global: { plugins: [pinia, i18n, router] },
    attachTo: document.body,
  })
  await flushPromises()
  return wrapper
}

//moves the app to another page and waits for it to load
export const goTo = async (path: string) => {
  await router.push(path)
  await flushPromises()
}

export { router }
