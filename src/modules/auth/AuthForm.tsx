import { useState } from 'react'
import { getSessionUser, signInUser, signUpUser, authInitialState } from './auth.service'
import type { Alert } from '../shared/types'

export type AuthMode = 'login' | 'register'

type AuthFormProps = {
  authMode: AuthMode
  setAuthMode: (mode: AuthMode) => void
  onLoggedIn: (user: Awaited<ReturnType<typeof getSessionUser>>) => void
  onAuthStateChange: (alert: Alert) => void
}

export function AuthForm({ authMode, setAuthMode, onLoggedIn, onAuthStateChange }: AuthFormProps) {
  const [authForm, setAuthForm] = useState(authInitialState)
  const [authLoading, setAuthLoading] = useState(false)

  const handleSubmit = async () => {
    const email = authForm.email.trim()
    const password = authForm.password.trim()

    if (!email || !password || (authMode === 'register' && !authForm.full_name.trim())) {
      onAuthStateChange({
        type: 'error',
        text: 'Email, contraseña y nombre son obligatorios.',
      })
      return
    }

    setAuthLoading(true)

    try {
      if (authMode === 'register') {
        const { data, error } = await signUpUser(authForm)

        if (error) throw error

        const user = await getSessionUser()
        onLoggedIn(user)

        if (data.user) {
          onAuthStateChange({
            type: 'success',
            text: 'Registro exitoso. Revisa tu email para confirmar la cuenta.',
          })
        }
      } else {
        const { error } = await signInUser(authForm)

        if (error) throw error

        const user = await getSessionUser()
        onLoggedIn(user)

        onAuthStateChange({
          type: 'success',
          text: 'Inicio de sesión exitoso.',
        })
      }

      setAuthForm({ ...authInitialState })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'No se pudo completar la autenticación.'
      onAuthStateChange({ type: 'error', text: message })
    } finally {
      setAuthLoading(false)
    }
  }

  return (
    <section className="auth-card">
      <div className="auth-header">
        <div className="tabs">
          <button
            type="button"
            className={authMode === 'login' ? 'tab active' : 'tab'}
            onClick={() => setAuthMode('login')}
          >
            Iniciar sesión
          </button>
          <button
            type="button"
            className={authMode === 'register' ? 'tab active' : 'tab'}
            onClick={() => setAuthMode('register')}
          >
            Registrarse
          </button>
        </div>
      </div>

      <div className="auth-form-grid">
        {authMode === 'register' && (
          <div className="field">
            <label>
              Nombre completo <span className="required">*</span>
            </label>
            <input
              type="text"
              value={authForm.full_name}
              onChange={(event) => setAuthForm((prev) => ({ ...prev, full_name: event.target.value }))}
            />
          </div>
        )}

        <div className="field">
          <label>
            Email <span className="required">*</span>
          </label>
          <input
            type="email"
            value={authForm.email}
            onChange={(event) => setAuthForm((prev) => ({ ...prev, email: event.target.value }))}
          />
        </div>

        <div className="field">
          <label>
            Contraseña <span className="required">*</span>
          </label>
          <input
            type="password"
            value={authForm.password}
            onChange={(event) => setAuthForm((prev) => ({ ...prev, password: event.target.value }))}
          />
        </div>

        {authMode === 'register' && <p className="helper-text">Las cuentas nuevas se registran como vendedor. Un administrador puede asignar otro rol.</p>}
      </div>

      <button type="button" className="primary-button auth-submit" onClick={handleSubmit} disabled={authLoading}>
        {authLoading ? 'Procesando...' : authMode === 'login' ? 'Ingresar' : 'Crear cuenta'}
      </button>
    </section>
  )
}
