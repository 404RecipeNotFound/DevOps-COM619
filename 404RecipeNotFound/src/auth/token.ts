//The JWT from signing in, kept in localStorage so a refresh or a new tab stays signed in until it expires.
import { ref } from 'vue'

const STORAGE_KEY = 'auth.token'

interface StoredToken {
  token: string
  //when the backend stops accepting it, in milliseconds like Date.now()
  expiresAt: number
}

const readStored = (): StoredToken | null => {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as StoredToken | null
    return stored?.token && stored.expiresAt ? stored : null
  } catch {
    return null
  }
}

const current = ref(readStored())

//for anything that needs to react to signing out or the token running out
export const storedToken = current

export const setToken = (token: string, expiresIn: number): void => {
  current.value = { token, expiresAt: Date.now() + expiresIn }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(current.value))
}

export const clearToken = (): void => {
  current.value = null
  localStorage.removeItem(STORAGE_KEY)
}

//null when signed out. An expired token is thrown away here, so it's never sent
export const getToken = (): string | null => {
  if (current.value && current.value.expiresAt <= Date.now()) clearToken()
  return current.value?.token ?? null
}
