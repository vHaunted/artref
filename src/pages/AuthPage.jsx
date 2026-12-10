import { useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../lib/AuthContext'

// Одна сторінка для входу (mode="login") і реєстрації (mode="register")
export default function AuthPage({ mode }) {
  const isRegister = mode === 'register'
  const { user, loading, login, register } = useAuth()
  const from = useLocation().state?.from || '/profile'
  const [form, setForm] = useState({ username: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  // Уже увійшли: переходимо далі (це спрацює і одразу після успішного входу)
  if (!loading && user) return <Navigate to={from} replace />

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  async function submit(e) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      if (isRegister) await register(form)
      else await login({ email: form.email, password: form.password })
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <main className="section auth">
      <form className="form auth-card" onSubmit={submit}>
        <h1 className="title"><em>{isRegister ? 'Create account' : 'Log in'}</em></h1>

        {isRegister && (
          <label>
            Username
            <input value={form.username} onChange={set('username')} required minLength={2} maxLength={30} autoComplete="username" />
          </label>
        )}
        <label>
          Email
          <input type="email" value={form.email} onChange={set('email')} required autoComplete="email" />
        </label>
        <label>
          Password
          <input
            type="password"
            value={form.password}
            onChange={set('password')}
            required
            minLength={isRegister ? 8 : undefined}
            autoComplete={isRegister ? 'new-password' : 'current-password'}
          />
        </label>
        {isRegister && <p className="hint">At least 8 characters.</p>}

        {error && <p className="form-msg error">{error}</p>}
        <button className="btn" type="submit" disabled={busy}>
          {busy ? 'Please wait…' : isRegister ? 'Create account' : 'Log in'}
        </button>

        <p className="form-alt">
          {isRegister ? (
            <>Already have an account? <Link to="/login" state={{ from }}>Log in</Link></>
          ) : (
            <>New here? <Link to="/register" state={{ from }}>Create an account</Link></>
          )}
        </p>
      </form>
    </main>
  )
}