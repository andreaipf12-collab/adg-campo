'use client'

import { createContext, useContext } from 'react'
import type { IUser } from '@adg/shared'

export interface AuthContextType {
  user: IUser | null
  token: string | null
  login: (email: string, password: string) => Promise<void>
  logout: () => void
  isLoading: boolean
}

export const AuthContext = createContext<AuthContextType>({
  user: null,
  token: null,
  login: async () => {},
  logout: () => {},
  isLoading: false,
})

export function useAuth() {
  return useContext(AuthContext)
}

export function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null
  return localStorage.getItem('adg_token')
}

export function getStoredUser(): IUser | null {
  if (typeof window === 'undefined') return null
  const raw = localStorage.getItem('adg_user')
  if (!raw) return null
  try {
    return JSON.parse(raw) as IUser
  } catch {
    return null
  }
}

export function storeAuth(token: string, user: IUser) {
  localStorage.setItem('adg_token', token)
  localStorage.setItem('adg_user', JSON.stringify(user))
}

export function clearAuth() {
  localStorage.removeItem('adg_token')
  localStorage.removeItem('adg_user')
  localStorage.removeItem('adg_refresh_token')
}

export function storeRefreshToken(token: string) {
  localStorage.setItem('adg_refresh_token', token)
}

export function getStoredRefreshToken(): string | null {
  if (typeof window === 'undefined') return null
  return localStorage.getItem('adg_refresh_token')
}
