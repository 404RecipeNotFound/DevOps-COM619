//The signed in user's own account details
//  PUT /account                   authenticated   updateAccount(names)
//  PUT /account/profile-picture   authenticated   updateProfilePicture(picture)
//These follow AccountController on the backend's feature/code-clean-up-hag branch, which isn't in Develop yet. Until it
//is, both come back as 404.
import { request } from './client'

export interface ApiAccount {
  uuid: string
  email: string
  firstName: string
  surname: string
  //Base64
  profilePicture: string | null
  createdAt: string
}

//the email address can't be changed
export const updateAccount = (names: { firstName: string; surname: string }): Promise<ApiAccount> =>
  request('PUT', '/account', names)

export const updateProfilePicture = (picture: Blob): Promise<ApiAccount> => {
  const form = new FormData()
  form.append('profilePicture', picture, 'profile-picture')
  return request('PUT', '/account/profile-picture', form)
}
