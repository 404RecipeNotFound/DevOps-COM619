import { createI18n } from 'vue-i18n'
import { CONFIG } from '../config/app'

//this is the standard language pack and internationalization "i18n" accroding to the internet, that vue uses.

//sets site language to english - can be used later for translations but in our case it is so
//certain words (like the name of the app) can be changed in only one place
const i18n = createI18n({
  legacy: false,
  locale: 'en',
  fallbackLocale: 'en',
  messages: {
    en: {
      app: { name: CONFIG.appName },
    },
  },
})

export default i18n
