//The backend profile endpoint is not available yet. Setting VITE_API_URL enables the
//expected endpoint; authenticated requests use the HttpOnly cookie and CSRF header.
//  PATCH {VITE_API_URL}/api/users/me   body: multipart/form-data { name?, avatar? (image file) }  ->  { name, avatarUrl }
//If the backend team picks different routes or field names, this file is the only place that needs to change.

import type { AuthUser } from '@/services/auth-service'
import { getCsrfToken } from '@/auth/api'

export interface ProfileChanges {
  name?: string
  avatar?: File
}

export type ProfileDetails = Pick<AuthUser, 'name' | 'avatarUrl'>

const API_URL = import.meta.env.VITE_API_URL as string | undefined

const patchProfile = async (changes: ProfileChanges): Promise<ProfileDetails> => {
  const body = new FormData()
  if (changes.name !== undefined) body.append('name', changes.name)
  if (changes.avatar) body.append('avatar', changes.avatar)

  const csrfToken = await getCsrfToken()
  const response = await fetch(API_URL + '/api/users/me', {
    method: 'PATCH',
    credentials: 'same-origin',
    headers: { 'X-XSRF-TOKEN': csrfToken },
    body,
  })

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

export const updateProfile = (changes: ProfileChanges) =>
  API_URL ? patchProfile(changes) : mockUpdateProfile(changes)
