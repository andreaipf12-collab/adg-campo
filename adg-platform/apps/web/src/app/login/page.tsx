'use client'

import { useState, FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { storeAuth, storeRefreshToken } from '@/lib/auth'

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001'

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })

      const json = await res.json()

      if (!res.ok) {
        setError(json.error ?? 'Credenciales inválidas')
        return
      }

      const { token, refreshToken, user } = json.data
      storeAuth(token, user)
      storeRefreshToken(refreshToken)
      router.push('/dashboard')
    } catch {
      setError('Error de conexión. Verifique que el servidor esté disponible.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-950 to-primary-800 px-4">
      <div className="w-full max-w-md">
        {/* Card */}
        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden">
          {/* Header */}
          <div className="bg-primary-900 px-8 py-8 text-center">
            <div className="w-16 h-16 rounded-2xl bg-adg-gold mx-auto flex items-center justify-center text-white font-bold text-2xl mb-3">
              ADG
            </div>
            <h1 className="text-white text-xl font-bold">Agro Dignity</h1>
            <p className="text-primary-300 text-sm mt-1">Plataforma de Cumplimiento EUDR</p>
          </div>

          {/* Form */}
          <div className="px-8 py-8">
            <h2 className="text-slate-800 text-lg font-semibold mb-6">Iniciar Sesión</h2>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label htmlFor="email" className="label">
                  Correo electrónico
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input"
                  placeholder="usuario@agrodignity.com"
                  required
                  autoComplete="email"
                />
              </div>

              <div>
                <label htmlFor="password" className="label">
                  Contraseña
                </label>
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input"
                  placeholder="••••••••"
                  required
                  autoComplete="current-password"
                />
              </div>

              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="btn-primary w-full flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Ingresando...
                  </>
                ) : (
                  'Ingresar'
                )}
              </button>
            </form>

            <div className="mt-6 pt-5 border-t border-slate-200">
              <p className="text-xs text-slate-400 text-center">
                Honduras · EUDR Regulation 2023/1115
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
