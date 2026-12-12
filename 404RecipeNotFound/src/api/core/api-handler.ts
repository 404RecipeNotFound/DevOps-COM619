//The base class every API handler extends. One handler per backend controller, e.g. AuthApiHandler for
///api/v1/auth. A handler only declares its resource path and typed methods. This class handles the rest:
//  - the /api/v1 prefix and the URL
//  - JSON bodies and responses (an empty body resolves to undefined), FormData for file uploads, and Blob
//    responses for images
//  - the CSRF token on every write (GET /api/v1/auth/csrf, sent back as X-CSRF-TOKEN)
//  - the JWT as `Authorization: Bearer ...` on authenticated requests
//  - turning every failure into an ApiError
//The format is written up in docs/internal/api_handler_format.md.
import { ApiError } from './api-error'
import { tokenStore as sharedTokenStore, type TokenStore } from './token-store'

//every @RestController in the Spring backend is served under this prefix (WebConfig.API_PREFIX)
export const API_BASE = '/api/v1'

//Spring Security's default header for the HttpSession CSRF token repository
export const CSRF_HEADER = 'X-CSRF-TOKEN'

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

export type QueryValue = string | number | boolean | null | undefined

export interface RequestOptions {
  //sent as JSON, or as multipart/form-data when it is a FormData (file uploads)
  body?: unknown
  //added to the URL, undefined and null values are left out
  query?: Record<string, QueryValue>
  //overrides the handler's authenticateByDefault for this one request
  auth?: boolean
  //'blob' for binary responses such as images. Defaults to JSON
  responseType?: 'json' | 'blob'
}

const WRITE_METHODS: ReadonlySet<HttpMethod> = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])

export abstract class ApiHandler {
  //whether requests send the JWT unless a call says otherwise. Public handlers leave this false: the backend's
  //JwtAuthFilter rejects an expired token with a 403 even on a public endpoint, so a token must never be sent
  //where it isn't needed
  protected readonly authenticateByDefault: boolean = false

  //resource is the controller's @RequestMapping, e.g. '/auth' or '/policies'
  protected constructor(
    protected readonly resource: string,
    protected readonly tokens: TokenStore = sharedTokenStore,
  ) {}

  //---- for subclasses ----

  protected get<T>(path = '', options: Omit<RequestOptions, 'body'> = {}): Promise<T> {
    return this.send<T>('GET', path, options)
  }

  protected post<T>(path = '', body?: unknown, options: RequestOptions = {}): Promise<T> {
    return this.send<T>('POST', path, { ...options, body })
  }

  protected put<T>(path = '', body?: unknown, options: RequestOptions = {}): Promise<T> {
    return this.send<T>('PUT', path, { ...options, body })
  }

  protected patch<T>(path = '', body?: unknown, options: RequestOptions = {}): Promise<T> {
    return this.send<T>('PATCH', path, { ...options, body })
  }

  protected delete<T = void>(path = '', options: Omit<RequestOptions, 'body'> = {}): Promise<T> {
    return this.send<T>('DELETE', path, options)
  }

  //---- the request pipeline, each step can be overridden ----

  protected async send<T>(
    method: HttpMethod,
    path: string,
    options: RequestOptions = {},
  ): Promise<T> {
    const authenticated = options.auth ?? this.authenticateByDefault
    const headers = await this.buildHeaders(method, options, authenticated)

    let response: Response
    try {
      response = await fetch(this.url(path, options.query), {
        method,
        //sends the JSESSIONID cookie the CSRF token is tied to
        credentials: 'same-origin',
        headers,
        ...(options.body !== undefined && { body: serialise(options.body) }),
      })
    } catch {
      throw new ApiError(0, 'Could not reach the server. Check your connection and try again.')
    }

    if (!response.ok) {
      const error = await ApiError.fromResponse(response)
      this.onError(error, authenticated)
      throw error
    }
    return options.responseType === 'blob'
      ? ((await response.blob()) as T)
      : this.parse<T>(response)
  }

  protected url(path: string, query?: Record<string, QueryValue>): string {
    const url = `${API_BASE}${this.resource}${path}`
    if (!query) return url

    const params = new URLSearchParams()
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null) params.append(key, String(value))
    }
    const search = params.toString()
    return search ? `${url}?${search}` : url
  }

  protected async buildHeaders(
    method: HttpMethod,
    options: RequestOptions,
    authenticated: boolean,
  ): Promise<Record<string, string>> {
    //Spring answers 406 when Accept doesn't cover what it sends, so binary requests accept any type
    const headers: Record<string, string> = {
      Accept: options.responseType === 'blob' ? '*/*' : 'application/json',
    }
    //FormData sets its own multipart Content-Type, with the boundary
    if (options.body !== undefined && !(options.body instanceof FormData)) {
      headers['Content-Type'] = 'application/json'
    }
    if (WRITE_METHODS.has(method)) headers[CSRF_HEADER] = await fetchCsrfToken()

    if (authenticated) {
      const token = this.tokens.get()
      if (!token) throw new ApiError(401, 'You need to be signed in to do that.')
      headers.Authorization = `Bearer ${token}`
    }
    return headers
  }

  protected async parse<T>(response: Response): Promise<T> {
    if (response.status === 204) return undefined as T
    const text = await response.text()
    return (text ? JSON.parse(text) : undefined) as T
  }

  //runs before an error is thrown. By default a 401, or a 403 caused by a bad or expired JWT, drops the token
  //so the app stops sending it
  protected onError(error: ApiError, authenticated: boolean): void {
    if (authenticated && isRejectedToken(error)) this.tokens.clear()
  }
}

//A handler for controllers where every endpoint needs a signed in user. Extend this rather than ApiHandler
//for anything outside /auth and the public GETs.
export abstract class AuthenticatedApiHandler extends ApiHandler {
  protected override readonly authenticateByDefault: boolean = true
}

const serialise = (body: unknown): BodyInit =>
  body instanceof FormData ? body : JSON.stringify(body)

const isRejectedToken = (error: ApiError): boolean => {
  if (error.status === 401) return true
  if (error.status !== 403) return false
  const reason = `${error.problem?.Description ?? ''} ${error.problem?.detail ?? ''}`.toLowerCase()
  return reason.includes('jwt')
}

//GET /api/v1/auth/csrf. The token is tied to the JSESSIONID cookie this request sets, so it is fetched fresh
//before every write rather than cached across sessions
export const fetchCsrfToken = async (): Promise<string> => {
  let response: Response
  try {
    response = await fetch(`${API_BASE}/auth/csrf`, { credentials: 'same-origin' })
  } catch {
    throw new ApiError(0, 'Could not reach the server. Check your connection and try again.')
  }
  if (!response.ok) throw await ApiError.fromResponse(response)

  const data = (await response.json().catch(() => null)) as { token?: unknown } | null
  if (typeof data?.token !== 'string' || !data.token) {
    throw new ApiError(response.status, 'The server did not provide a CSRF token.')
  }
  return data.token
}
