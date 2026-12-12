//The one error type every API call throws. docs/internal/api_handler_format.md explains the error format.
import type { ProblemDetail } from '../types/problem-detail'

//thrown for any non-2xx response, and for a request that never reached the server (status 0)
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    //the backend's RFC 9457 error body, when it sent one
    public readonly problem: ProblemDetail | null = null,
  ) {
    super(message)
    this.name = 'ApiError'
  }

  //true when the server never answered: offline, DNS, CORS, the tunnel being down
  get isNetworkError(): boolean {
    return this.status === 0
  }

  //turns a failed response into an ApiError, taking the message from the ProblemDetail body when there is one.
  //Spring puts the human readable reason in `detail`. Older endpoints put it in `message`
  static async fromResponse(response: Response): Promise<ApiError> {
    const body = (await response.json().catch(() => null)) as
      (ProblemDetail & { message?: unknown }) | null
    const problem = body && typeof body === 'object' ? body : null

    const message =
      (typeof problem?.detail === 'string' && problem.detail) ||
      (typeof problem?.message === 'string' && problem.message) ||
      `Request failed (${response.status}). Please try again.`

    return new ApiError(response.status, message, problem)
  }
}
