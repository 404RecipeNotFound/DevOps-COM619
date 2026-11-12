//TODO: the backend isn't built yet. Like auth-service.ts, setting VITE_API_URL in a .env.local file switches these
//functions over to the real endpoints, and leaving it unset uses the mock below.
//Expected API (requires the auth token as a Bearer header):
//  PATCH {VITE_API_URL}/api/users/me   body: multipart/form-data { name?, avatar? (image file) }  ->  { name, avatarUrl }
//If the backend team picks different routes or field names, this file is the only place that needs to change.

import type { AuthUser } from '@/services/auth-service'

export interface ProfileChanges {
  name?: string
  avatar?: File
}

export type ProfileDetails = Pick<AuthUser, 'name' | 'avatarUrl'>

const API_URL = import.meta.env.VITE_API_URL as string | undefined

const patchProfile = async (token: string, changes: ProfileChanges): Promise<ProfileDetails> => {
  const body = new FormData()
  if (changes.name !== undefined) body.append('name', changes.name)
  if (changes.avatar) body.append('avatar', changes.avatar)

  //no Content-Type header here, the browser sets it (with the multipart boundary) for FormData
  const response = await fetch(API_URL + '/api/users/me', {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}` },
    body,
  })

  //try to pull an error message out of the response, otherwise fall back to a generic one
  if (!response.ok) {
    const data = await response.json().catch(() => null)
    throw new Error(data?.message ?? 'Something went wrong, please try again.')
  }

  return response.json()
}

const readAsDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(new Error('Could not read that image, please try another.'))
    reader.readAsDataURL(file)
  })

//fake response so the profile page can be used before the backend exists - remove once the API is live
//the picture is turned into a data URL so it can be kept in localStorage instead of on a server
const mockUpdateProfile = async (changes: ProfileChanges): Promise<ProfileDetails> => {
  await new Promise((resolve) => setTimeout(resolve, 500))
  return {
    ...(changes.name !== undefined && { name: changes.name }),
    ...(changes.avatar && { avatarUrl: await readAsDataUrl(changes.avatar) }),
  }
}

export const updateProfile = (token: string, changes: ProfileChanges) =>
  API_URL ? patchProfile(token, changes) : mockUpdateProfile(changes)
