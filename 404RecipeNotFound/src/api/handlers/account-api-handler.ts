//  PUT /api/v1/account/profile   JWT + CSRF   updateProfile({ firstName, surname })
//UserProfileController, from the backend branch 62-update-user-information (not yet merged into Develop).
//Both names are required. Blank, emoji, control characters or over 255 characters is a 400.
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
}
