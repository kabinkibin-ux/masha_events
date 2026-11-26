let csrfToken
const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, '')

export class ApiError extends Error {
  constructor(message, status, details) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.details = details
  }
}

async function readResponse(response) {
  const payload = await response.json().catch(() => ({}))
  if (!response.ok) {
    const error = payload.error || {}
    throw new ApiError(
      typeof error === 'string' ? error : error.message || payload.message || 'The request could not be completed.',
      response.status,
      error.details,
    )
  }
  return payload.data ?? payload
}

async function getCsrfToken(forceRefresh = false) {
  if (csrfToken && !forceRefresh) return csrfToken
  const response = await fetch(`${apiBaseUrl}/auth/csrf`, {
    credentials: 'include',
    headers: { Accept: 'application/json' },
  })
  const data = await readResponse(response)
  csrfToken = data.token
  if (!csrfToken) throw new ApiError('The security token could not be retrieved.', response.status)
  return csrfToken
}

async function hasInvalidCsrfToken(response) {
  if (response.status !== 403) return false
  const payload = await response.clone().json().catch(() => null)
  return payload?.error?.code === 'csrf_invalid'
}

export function clearCsrfToken() {
  csrfToken = undefined
}

export async function apiRequest(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase()
  const isUnsafeMethod = !['GET', 'HEAD', 'OPTIONS'].includes(method)
  const headers = new Headers(options.headers || {})
  headers.set('Accept', 'application/json')
  let body = options.body

  if (body && !(body instanceof FormData) && typeof body !== 'string') {
    headers.set('Content-Type', 'application/json')
    body = JSON.stringify(body)
  }

  if (isUnsafeMethod) {
    headers.set('X-CSRF-Token', await getCsrfToken(true))
  }

  const sendRequest = async () => {
    try {
      return await fetch(`${apiBaseUrl}${path}`, {
        ...options,
        method,
        headers,
        body,
        credentials: 'include',
      })
    } catch {
      throw new ApiError('Unable to reach the server. Please try again later.', 0)
    }
  }

  let response = await sendRequest()
  if (isUnsafeMethod && await hasInvalidCsrfToken(response)) {
    clearCsrfToken()
    headers.set('X-CSRF-Token', await getCsrfToken(true))
    response = await sendRequest()
  }

  if (response.status === 401 && !path.startsWith('/auth/login')) {
    window.dispatchEvent(new CustomEvent('admin:unauthorized'))
  }
  return readResponse(response)
}
