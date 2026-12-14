import { createApp, type App } from 'vue'

//runs a composable inside a real component, so lifecycle hooks like onBeforeUnmount work.
//call app.unmount() to fire the unmount hooks
export const withSetup = <T>(composable: () => T, install?: (app: App) => void): [T, App] => {
  let result!: T
  const app = createApp({
    setup() {
      result = composable()
      return () => null
    },
  })
  install?.(app)
  app.mount(document.createElement('div'))
  return [result, app]
}
