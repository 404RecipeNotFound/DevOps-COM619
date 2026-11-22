import { ref } from 'vue'

export type Theme = 'light' | 'dark'

//key is also read by the inline script in index.html so the page doesn't flash light before Vue loads
export const THEME_STORAGE_KEY = 'theme'

const readStoredTheme = (): Theme | null => {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY)
    return stored === 'light' || stored === 'dark' ? stored : null
  } catch {
    return null
  }
}

//no saved choice, so fall back to the OS setting
const systemTheme = (): Theme =>
  window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'

//shared between every component, so the desktop and mobile toggles stay in sync
const theme = ref<Theme>(readStoredTheme() ?? systemTheme())

const applyTheme = (value: Theme) => {
  document.documentElement.classList.toggle('dark', value === 'dark')
}

applyTheme(theme.value)

export const useTheme = () => {
  const setTheme = (value: Theme) => {
    theme.value = value
    applyTheme(value)
    try {
      localStorage.setItem(THEME_STORAGE_KEY, value)
    } catch {
      //storage can be blocked (private mode etc), the theme still applies for this visit
    }
  }

  const toggleTheme = () => setTheme(theme.value === 'dark' ? 'light' : 'dark')

  return { theme, setTheme, toggleTheme }
}
