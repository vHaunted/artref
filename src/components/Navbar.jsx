import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useAuth } from '../lib/AuthContext'

export default function Navbar() {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  const { user, loading } = useAuth()

  // Закриваємо меню коли користувач перейшов на іншу сторінку
  useEffect(() => {
    setOpen(false)
  }, [pathname])

  return (
    <nav className="nav">
      <Link to="/" className="logo">
        <img src="/images/logo.png" alt="" onError={(e) => (e.currentTarget.style.display = 'none')} />
        <span>Tvorý</span>
      </Link>

      <button className="burger" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span />
        <span />
        <span />
      </button>

      <div className={open ? 'nav-links open' : 'nav-links'}>
        <NavLink to="/explore">3D Models</NavLink>
        <NavLink to="/value-study">Reference Analysis</NavLink>
        {!loading &&
          (user ? (
            <NavLink to="/profile" className="nav-user">{user.username}</NavLink>
          ) : (
            <NavLink to="/login" className="nav-user">Log in</NavLink>
          ))}
      </div>
    </nav>
  )
}