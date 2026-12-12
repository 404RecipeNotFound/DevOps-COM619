//Request and response shapes for /api/v1/auth, matching AuthenticationController in COM619-Controller.

//POST /api/v1/auth/signup (UsersRequestModel)
export interface SignUpRequest {
  emailAddress: string
  password: string
  //optional: left out or blank is stored as null
  firstName?: string
  surname?: string
  //both must be true or the backend answers 400
  agreedToPrivacyPolicy: boolean
  agreedToTermsOfService: boolean
}

//POST /api/v1/auth/login (UsersLoginModel). Accounts are identified by email, there is no username
export interface LogInRequest {
  emailAddress: string
  password: string
}

//POST /api/v1/auth/login response
export interface LoginResponse {
  token: string
  //milliseconds until the token expires
  expiresIn: number
}

//UserDetailDto, as returned by signup and GET /api/v1/auth/me. Users are only ever identified by uuid: the
//backend never sends the users table's numeric id, the password hash or the picture bytes (the picture is
//GET /api/v1/user/me/profile-picture). Dates are ISO-8601 LocalDateTime strings without a zone,
//e.g. "2026-12-12T13:41:24.123"
export interface UserDetailDto {
  uuid: string
  email: string
  firstName: string | null
  surname: string | null
  privacyPolicyAcceptedAt: string | null
  termsOfServiceAcceptedAt: string | null
  createdAt: string
}
