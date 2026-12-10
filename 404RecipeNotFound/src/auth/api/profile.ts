//The signed in user's profile. Signup doesn't create one, and recipes, comments, reactions and preferences need it.
//  GET    /recipe/me/profile   authenticated + profile          getMyProfile()
//  POST   /recipe/me/profile   authenticated + CSRF             createMyProfile(profile)
//  PUT    /recipe/me/profile   authenticated + profile + CSRF   updateMyProfile(profile)
//  DELETE /recipe/me/profile   authenticated + profile + CSRF   deleteMyProfile()
import { request, type ApiRow } from './client'

export interface ProfileInput {
  //up to 100 characters
  firstName: string
  //up to 100 characters
  surname: string
  //raw Base64, 2MB max once decoded. Leaving it out of a PUT clears the current picture
  profilePictureThumbnail?: string
}

export interface ApiProfile extends ApiRow {
  first_name: string
  surname: string
  //Base64
  profile_picture_thumbnail: string | null
  created_at: string
}

export const getMyProfile = (): Promise<ApiProfile> => request('GET', '/me/profile')

//once per account, 409 if it already exists
export const createMyProfile = (profile: ProfileInput): Promise<ApiProfile> =>
  request('POST', '/me/profile', profile)

export const updateMyProfile = (profile: ProfileInput): Promise<ApiProfile> =>
  request('PUT', '/me/profile', profile)

//409 while recipes, comments, reactions or preferences still reference it
export const deleteMyProfile = (): Promise<void> => request('DELETE', '/me/profile')
