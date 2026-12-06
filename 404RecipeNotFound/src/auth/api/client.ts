//Shared request plumbing for every file in this folder. docs/BACKEND_API.md lists every endpoint and its access rules.
//- URLs are relative (/recipe/...). In dev, Vite proxies /recipe/ to the backend (see vite.config.ts),
//  so the browser treats every call as same-origin.
//- Requests use credentials: 'same-origin' so the browser sends the HttpOnly AUTH_TOKEN cookie itself.
//  Nothing here reads or stores the JWT, and no Bearer or Cookie header is ever set by hand.
//- Every write (POST, PUT, DELETE) gets a CSRF token from GET /recipe/csrf and sends it as X-XSRF-TOKEN.
//- Request bodies are JSON in camelCase, responses come back in the database's snake_case.

const BASE = '/recipe'

type Method = 'GET' | 'POST' | 'PUT' | 'DELETE'

//every database record the API returns has these
export interface ApiRow {
  id: number
  uuid: string
}

//thrown for any non-2xx response, status lets callers tell 401/403/404/409 apart
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

const readErrorMessage = async (response: Response): Promise<string> => {
  const data = (await response.json().catch(() => null)) as { message?: unknown } | null
  return typeof data?.message === 'string' && data.message
    ? data.message
    : `Request failed (${response.status}). Please try again.`
}

//GET /recipe/csrf - also sets the XSRF-TOKEN cookie
export const getCsrfToken = async (): Promise<string> => {
  const response = await fetch(`${BASE}/csrf`, { credentials: 'same-origin' })
  if (!response.ok) throw new ApiError(response.status, 'Could not get a CSRF token.')

  const data = (await response.json()) as { token?: string }
  if (!data.token) throw new ApiError(response.status, 'The server did not provide a CSRF token.')
  return data.token
}

//path is relative to /recipe, e.g. request('GET', '/recipes/1')
export const request = async <T>(method: Method, path: string, body?: object): Promise<T> => {
  const headers: Record<string, string> = {}
  if (body) headers['Content-Type'] = 'application/json'
  if (method !== 'GET') headers['X-XSRF-TOKEN'] = await getCsrfToken()

  const response = await fetch(`${BASE}${path}`, {
    method,
    credentials: 'same-origin',
    headers,
    ...(body && { body: JSON.stringify(body) }),
  })

  if (!response.ok) throw new ApiError(response.status, await readErrorMessage(response))
  //204 (login, logout, deletes) has no body, and signup's 200 may not either
  const text = response.status === 204 ? '' : await response.text()
  return (text ? JSON.parse(text) : undefined) as T
}
