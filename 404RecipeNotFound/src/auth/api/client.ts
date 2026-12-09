//Shared request plumbing for every file in this folder. docs/BACKEND_API.md lists every endpoint and its access rules.
//- URLs are relative. In dev, Vite proxies the backend's paths (see vite.config.ts), so every call is same-origin.
//- Signed in requests send the JWT from login as a Bearer token (see ../token.ts).
//- Bodies are JSON in camelCase both ways, except photo uploads which are FormData.
import { getToken } from '../token'

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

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

//the backend explains errors in `detail`, but some (like a 403 for not being signed in) have no body at all
const readErrorMessage = async (response: Response): Promise<string> => {
  const data = (await response.json().catch(() => null)) as { detail?: unknown } | null
  return typeof data?.detail === 'string' && data.detail
    ? data.detail
    : `Request failed (${response.status}). Please try again.`
}

export const request = async <T>(method: Method, path: string, body?: object): Promise<T> => {
  const headers: Record<string, string> = {}
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`

  //the browser sets the content type of FormData itself, as it includes a generated boundary
  const isForm = body instanceof FormData
  if (body && !isForm) headers['Content-Type'] = 'application/json'

  const response = await fetch(path, {
    method,
    headers,
    ...(body && { body: isForm ? body : JSON.stringify(body) }),
  })

  if (!response.ok) throw new ApiError(response.status, await readErrorMessage(response))
  //204 (deletes) has no body
  const text = response.status === 204 ? '' : await response.text()
  return (text ? JSON.parse(text) : undefined) as T
}
