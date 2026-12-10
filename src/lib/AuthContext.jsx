import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api } from './api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true) // поки перевіряємо, чи користувач уже увійшов

  useEffect(() => {
    const check = () =>
      api('/me')
        .then(setUser)
        .catch((e) => { if (e.status === 401) setUser(null) })
    check().finally(() => setLoading(false))
    // Увійшли в іншій вкладці (наприклад, за посиланням "Log in" з кнопки збереження): підхоплюємо, коли повернулись сюди
    window.addEventListener('focus', check)
    return () => window.removeEventListener('focus', check)
  }, [])

  const register = useCallback(async (data) => {
    const u = await api('/auth/register', { method: 'POST', body: data })
    setUser(u)
    return u
  }, [])

  const login = useCallback(async (data) => {
    const u = await api('/auth/login', { method: 'POST', body: data })
    setUser(u)
    return u
  }, [])

  const logout = useCallback(async () => {
    await api('/auth/logout', { method: 'POST' }).catch(() => {})
    setUser(null)
  }, [])

  const updateProfile = useCallback(async (data) => {
    const u = await api('/me', { method: 'PATCH', body: data })
    setUser(u)
    return u
  }, [])

  const changePassword = useCallback((data) => api('/me/password', { method: 'PATCH', body: data }), [])

  const deleteAccount = useCallback(async (password) => {
    await api('/me', { method: 'DELETE', body: { password } })
    setUser(null)
  }, [])

  // Зірочка: спочатку одразу міняємо на екрані, потім кажемо серверу; якщо не вийшло, повертаємо як було
  const toggleFavorite = useCallback(
    async (modelId) => {
      if (!user) return
      const before = user.favorites
      const has = before.includes(modelId)
      setUser((u) => ({ ...u, favorites: has ? before.filter((id) => id !== modelId) : [...before, modelId] }))
      try {
        const saved = await api(`/favorites/${encodeURIComponent(modelId)}`, { method: has ? 'DELETE' : 'PUT' })
        setUser((u) => ({ ...u, favorites: saved }))
      } catch {
        setUser((u) => ({ ...u, favorites: before }))
      }
    },
    [user]
  )

  const value = useMemo(
    () => ({ user, loading, register, login, logout, updateProfile, changePassword, deleteAccount, toggleFavorite }),
    [user, loading, register, login, logout, updateProfile, changePassword, deleteAccount, toggleFavorite]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}