import { getStoredToken, getStoredRefreshToken, storeAuth, clearAuth } from './auth'
import type { IUser } from '@adg/shared'

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001'

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public data?: unknown
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = getStoredRefreshToken()
  if (!refreshToken) return null

  try {
    const res = await fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    })

    if (!res.ok) {
      clearAuth()
      return null
    }

    const json = await res.json()
    const newToken = json.data?.token as string
    const user = getStoredUser()
    if (newToken && user) {
      storeAuth(newToken, user)
    }
    return newToken
  } catch {
    clearAuth()
    return null
  }
}

function getStoredUser(): IUser | null {
  if (typeof window === 'undefined') return null
  const raw = localStorage.getItem('adg_user')
  if (!raw) return null
  try {
    return JSON.parse(raw) as IUser
  } catch {
    return null
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  retry = true
): Promise<T> {
  const token = getStoredToken()

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers as Record<string, string> | undefined),
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  })

  if (res.status === 401 && retry) {
    const newToken = await refreshAccessToken()
    if (newToken) {
      return request<T>(path, options, false)
    }
    if (typeof window !== 'undefined') {
      window.location.href = '/login'
    }
    throw new ApiError(401, 'Session expired')
  }

  const json = await res.json().catch(() => ({}))

  if (!res.ok) {
    throw new ApiError(res.status, json.error ?? 'Request failed', json)
  }

  return json as T
}

export const api = {
  get: <T>(path: string) => request<T>(path, { method: 'GET' }),
  post: <T>(path: string, body: unknown) =>
    request<T>(path, { method: 'POST', body: JSON.stringify(body) }),
  patch: <T>(path: string, body: unknown) =>
    request<T>(path, { method: 'PATCH', body: JSON.stringify(body) }),
  delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
}
