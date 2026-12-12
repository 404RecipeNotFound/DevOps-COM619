//Shapes for UserProfileController (PUT /api/v1/account/profile) in COM619-Controller.

//UpdateUserProfileRequest. Both are required: blank, emoji or over 255 characters is a 400
export interface UpdateUserProfileRequest {
  firstName: string
  surname: string
}

//UserProfileDto
export interface UserProfileDto {
  uuid: string
  email: string
  firstName: string | null
  surname: string | null
  createdAt: string
}
