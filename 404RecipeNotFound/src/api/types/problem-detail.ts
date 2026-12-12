//The error body the Spring backend sends for every failed request (RFC 9457, Spring's ProblemDetail).
//GlobalExceptionHandler adds a `Description` property for security errors (bad credentials, expired JWT...).
export interface ProblemDetail {
  type?: string
  title?: string
  status?: number
  //the human readable reason, e.g. "You must agree to the privacy policy to sign up"
  detail?: string
  instance?: string
  //set by GlobalExceptionHandler, e.g. "The JWT token has expired"
  Description?: string
}
