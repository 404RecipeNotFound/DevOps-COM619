//Profile pictures, cached so each one is fetched once rather than on every page load, comment list or session refresh.
//They're kept in memory, and in sessionStorage so a reload doesn't fetch them all again. Like the token
//(src/api/core/token-store.ts), nothing goes in localStorage, so they're gone when the tab closes.
//A user with no picture is cached too (as undefined), so their 404 isn't asked for again either.
//An entry is trusted for AVATAR_TTL_MS, after which it's fetched again, so other people's new pictures show up
//eventually. Our own picture is refetched straight away when we change it: see refreshAvatar.
import { userApi } from '@/api'
import { blobToDataUrl } from '@/utils/base64-image'

export const AVATAR_TTL_MS = 30 * 60 * 1000

const STORAGE_PREFIX = 'avatar:'

type Entry = { url: string | undefined; at: number }
type Fetcher = () => Promise<Blob | null>

//the promise is shared, so pictures asked for at the same time only cause one request
const memory = new Map<string, { value: Promise<string | undefined>; at: number }>()

//sessionStorage can be missing or throw (private mode, storage disabled, quota), so it's only ever a bonus
const storage = (): Storage | null => {
  try {
    return typeof sessionStorage === 'undefined' ? null : sessionStorage
  } catch {
    return null
  }
}

const isFresh = (at: number) => Date.now() - at < AVATAR_TTL_MS

const readStored = (userUuid: string): Entry | null => {
  try {
    const raw = storage()?.getItem(STORAGE_PREFIX + userUuid)
    if (!raw) return null
    const entry = JSON.parse(raw) as { url?: string | null; at: number }
    return { url: entry.url ?? undefined, at: entry.at }
  } catch {
    return null
  }
}

const removeStored = (userUuid: string) => {
  try {
    storage()?.removeItem(STORAGE_PREFIX + userUuid)
  } catch {
    //nothing to clean up
  }
}

const storedKeys = (store: Storage) =>
  Array.from({ length: store.length }, (_, i) => store.key(i)).filter(
    (key): key is string => !!key?.startsWith(STORAGE_PREFIX),
  )

const writeStored = (userUuid: string, entry: Entry) => {
  const store = storage()
  if (!store) return
  const value = JSON.stringify({ url: entry.url ?? null, at: entry.at })
  try {
    store.setItem(STORAGE_PREFIX + userUuid, value)
  } catch {
    //probably full: drop the other cached pictures and try once more, a picture too big to fit stays in memory only
    storedKeys(store).forEach((key) => store.removeItem(key))
    try {
      store.setItem(STORAGE_PREFIX + userUuid, value)
    } catch {
      //memory only
    }
  }
}

const load = (userUuid: string, fetcher: Fetcher) => {
  const at = Date.now()
  const value = fetcher()
    .then((blob) => (blob ? blobToDataUrl(blob) : undefined))
    .then((url) => {
      writeStored(userUuid, { url, at })
      return url
    })
    .catch(() => {
      //a failed fetch just means the initials for now, and isn't cached so the next look tries again
      if (memory.get(userUuid)?.value === value) memory.delete(userUuid)
      return undefined
    })
  memory.set(userUuid, { value, at })
  return value
}

//a user's picture as a data URL, or undefined if they have none.
//fetcher is how to get it if it isn't cached, by default GET /api/v1/user/{userUuid}/profile-picture
export const getAvatar = (
  userUuid: string,
  fetcher: Fetcher = () => userApi.getProfilePicture(userUuid),
): Promise<string | undefined> => {
  const cached = memory.get(userUuid)
  if (cached && isFresh(cached.at)) return cached.value

  const stored = readStored(userUuid)
  if (stored && isFresh(stored.at)) {
    const value = Promise.resolve(stored.url)
    memory.set(userUuid, { value, at: stored.at })
    return value
  }
  return load(userUuid, fetcher)
}

//ignores the cache and fetches the picture again, e.g. straight after saving a new one
export const refreshAvatar = (
  userUuid: string,
  fetcher: Fetcher = () => userApi.getProfilePicture(userUuid),
): Promise<string | undefined> => {
  memory.delete(userUuid)
  removeStored(userUuid)
  return load(userUuid, fetcher)
}

//forgets every cached picture, on sign out and in tests
export const clearAvatarCache = (): void => {
  memory.clear()
  const store = storage()
  if (!store) return
  try {
    storedKeys(store).forEach((key) => store.removeItem(key))
  } catch {
    //nothing to clean up
  }
}
