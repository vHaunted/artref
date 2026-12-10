import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/AuthContext'

// Зірочка "в улюблені". Працює і всередині картки (яка є посиланням), і на сторінці моделі.
export default function FavoriteButton({ modelId, className = '' }) {
  const { user, toggleFavorite } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const starred = Boolean(user?.favorites.includes(modelId))

  const onClick = (e) => {
    e.preventDefault() // щоб клік по зірочці не відкривав картку
    e.stopPropagation()
    if (!user) return navigate('/login', { state: { from: pathname } })
    toggleFavorite(modelId)
  }

  const label = starred ? 'Remove from favourites' : 'Add to favourites'
  return (
    <button
      type="button"
      className={['fav-btn', starred ? 'active' : '', className].filter(Boolean).join(' ')}
      onClick={onClick}
      aria-label={label}
      aria-pressed={starred}
      title={user ? label : 'Log in to save favourites'}
    >
      {starred ? '★' : '☆'}
    </button>
  )
}