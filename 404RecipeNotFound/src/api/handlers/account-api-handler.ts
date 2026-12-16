//  PUT    /api/v1/account/profile   JWT + CSRF   updateProfile({ firstName, surname })
//  DELETE /api/v1/account/profile   JWT + CSRF   deleteAccount()                       204
//UserProfileController.
//Both names are required. Blank, emoji, control characters or over 255 characters is a 400.
//Deleting the account also deletes the user's recipes, comments, likes and favourites, for good.
import { AuthenticatedApiHandler } from '../core/api-handler'
import type { TokenStore } from '../core/token-store'
import type { UpdateUserProfileRequest, UserProfileDto } from '../types/account'

export class AccountApiHandler extends AuthenticatedApiHandler {
  constructor(tokens?: TokenStore) {
    super('/account', tokens)
  }

  updateProfile(request: UpdateUserProfileRequest): Promise<UserProfileDto> {
    return this.put<UserProfileDto>('/profile', request)
  }

  deleteAccount(): Promise<void> {
    return this.delete('/profile')
  }
}
