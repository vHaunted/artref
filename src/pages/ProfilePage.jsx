import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import ModelCard from '../components/ModelCard'
import { MODELS } from '../data/models'
import { useAuth } from '../lib/AuthContext'
import { api } from '../lib/api'

function Message({ msg }) {
  if (!msg) return null
  return <p className={msg.ok ? 'form-msg ok' : 'form-msg error'}>{msg.text}</p>
}

// ---------- Улюблені ----------
function FavoritesTab() {
  const { user } = useAuth()
  const favorites = MODELS.filter((m) => user.favorites.includes(m.id))

  if (favorites.length === 0) {
    return <p className="hint">No favourites yet. Click the ☆ on any model to save it here.</p>
  }
  return (
    <div className="profile-cards">
      {favorites.map((m) => (
        <ModelCard key={m.id} model={m} to={`/explore/${m.id}`} />
      ))}
    </div>
  )
}

// ---------- Збережені зображення ----------

// Короткий опис налаштувань, з якими зображення було збережене
function describeSettings(item) {
  const st = item.settings || {}
  const out = []
  const sign = (n) => (n > 0 ? `+${n}` : `${n}`)
  const tones = (o) => {
    if (o.gray) out.push('Black & white')
    if (o.limit) out.push(`${o.tones} tones`)
    if (o.contrast) out.push(`Contrast ${sign(o.contrast)}`)
    if (o.brightness) out.push(`Brightness ${sign(o.brightness)}`)
  }
  if (item.kind === 'analysis') {
    if (st.squint > 0) out.push(`Squint ${st.squint}%`)
    tones(st)
    if (st.flipH) out.push('Mirrored')
    if (st.flipV) out.push('Flipped')
    if (st.grid) out.push(`Grid ${st.grid.cols} columns`)
  } else {
    const n = st.lights?.length
    if (n) out.push(`${n} ${n === 1 ? 'light' : 'lights'}`)
    const scene = st.scene || {}
    tones(scene)
    if (scene.wireframe) out.push('Wireframe')
    if (scene.grid) out.push('Perspective grid')
  }
  return out
}

// Перегляд зображення на весь екран: стрілк листають, Esc закриває
function Lightbox({ items, index, onIndex, onClose, onDownload, onDelete }) {
  const item = items[index]
  const many = items.length > 1
  const prev = () => onIndex((index - 1 + items.length) % items.length)
  const next = () => onIndex((index + 1) % items.length)

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
      else if (e.key === 'ArrowLeft' && many) prev()
      else if (e.key === 'ArrowRight' && many) next()
    }
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden' // сторінка під зображенням не прокручується
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  })

  if (!item) return null
  const chips = describeSettings(item)

  return (
    <div className="lightbox" role="dialog" aria-modal="true" aria-label={item.title || 'Saved image'} onClick={onClose}>
      <button type="button" className="lb-close" aria-label="Close" onClick={onClose}>✕</button>
      {many && (
        <button type="button" className="lb-nav prev" aria-label="Previous" onClick={(e) => { e.stopPropagation(); prev() }}>‹</button>
      )}
      <figure className="lb-figure" onClick={(e) => e.stopPropagation()}>
        <img src={item.url} alt={item.title || 'Saved image'} />
        <figcaption>
          <div className="lb-info">
            <b>{item.title || (item.kind === 'model' ? '3D model' : 'Reference Analysis')}</b>
            <span>{new Date(item.createdAt).toLocaleDateString()}{many ? ` · ${index + 1} / ${items.length}` : ''}</span>
            {chips.length > 0 && (
              <span className="lb-chips">
                {chips.map((c) => <span key={c} className="lb-chip">{c}</span>)}
              </span>
            )}
          </div>
          <div className="lb-actions">
            {item.modelId && <Link to={`/explore/${item.modelId}`} className="btn small">Open model</Link>}
            <button type="button" className="btn small" onClick={() => onDownload(item)}>Save image</button>
            <button type="button" className="btn small" onClick={() => onDelete(item.id)}>Delete</button>
          </div>
        </figcaption>
      </figure>
      {many && (
        <button type="button" className="lb-nav next" aria-label="Next" onClick={(e) => { e.stopPropagation(); next() }}>›</button>
      )}
    </div>
  )
}

function SavedTab() {
  const [items, setItems] = useState(null)
  const [error, setError] = useState('')
  const [viewer, setViewer] = useState(null) // { kind, index } або null

  useEffect(() => {
    api('/images')
      .then(setItems)
      .catch((e) => setError(e.message))
  }, [])

  async function remove(id) {
    if (!window.confirm('Delete this image?')) return
    try {
      await api(`/images/${id}`, { method: 'DELETE' })
      // якщо видалили зображення, відкрите в перегляді, показуємо сусіднє (або закриваємо)
      setViewer((v) => {
        if (!v) return v
        const left = items.filter((i) => i.kind === v.kind && i.id !== id).length
        return left === 0 ? null : { ...v, index: Math.min(v.index, left - 1) }
      })
      setItems((list) => list.filter((i) => i.id !== id))
    } catch (e) {
      setError(e.message)
    }
  }

  // Зберегти файл на пристрій: завантажуємо картинку і віддаємо браузеру як файл
  async function downloadImage(item) {
    try {
      const res = await fetch(item.url)
      if (!res.ok) throw new Error()
      const blob = await res.blob()
      const ext = blob.type === 'image/png' ? 'png' : blob.type === 'image/jpeg' ? 'jpg' : 'webp'
      const base =
        (item.title || (item.kind === 'model' ? 'model' : 'value-study'))
          .replace(/[^\p{L}\p{N}_-]+/gu, '-')
          .replace(/^-+|-+$/g, '') || 'image'
      const date = new Date(item.createdAt).toISOString().slice(0, 10)
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = `${base}-${date}.${ext}`
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 1000)
    } catch {
      setError('Could not save the image. Please try again.')
    }
  }

  if (error) return <p className="form-msg error">{error}</p>
  if (!items) return <p className="hint">Loading…</p>
  if (items.length === 0) {
    return <p className="hint">Nothing saved yet. Use “Save to profile” in Reference Analysis or on a 3D model.</p>
  }

  const groups = [
    ['analysis', 'Reference Analysis'],
    ['model', '3D models'],
  ]
  const viewerItems = viewer ? items.filter((i) => i.kind === viewer.kind) : []

  return (
    <>
      {groups.map(([kind, name]) => {
        const list = items.filter((i) => i.kind === kind)
        if (list.length === 0) return null
        return (
          <section key={kind} className="saved-group">
            <h2>{name}</h2>
            <div className="saved-grid">
              {list.map((i, index) => (
                <figure key={i.id} className="saved-card">
                  <button type="button" className="saved-thumb" title="View" onClick={() => setViewer({ kind, index })}>
                    <img src={i.url} alt={i.title || name} loading="lazy" />
                  </button>
                  <figcaption>
                    <span className="saved-title">{i.title || new Date(i.createdAt).toLocaleDateString()}</span>
                    <span className="saved-actions">
                      <button type="button" onClick={() => setViewer({ kind, index })}>View</button>
                      <button type="button" onClick={() => downloadImage(i)}>Save image</button>
                      {i.modelId && <Link to={`/explore/${i.modelId}`}>Open model</Link>}
                      <button type="button" onClick={() => remove(i.id)}>Delete</button>
                    </span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </section>
        )
      })}

      {viewer && viewerItems.length > 0 && (
        <Lightbox
          items={viewerItems}
          index={Math.min(viewer.index, viewerItems.length - 1)}
          onIndex={(index) => setViewer({ ...viewer, index })}
          onClose={() => setViewer(null)}
          onDownload={downloadImage}
          onDelete={remove}
        />
      )}
    </>
  )
}

// ---------- Налаштування акаунта ----------
function SettingsTab() {
  const { user, updateProfile, changePassword, deleteAccount } = useAuth()
  const navigate = useNavigate()
  const [profile, setProfile] = useState({ username: user.username, email: user.email })
  const [profileMsg, setProfileMsg] = useState(null)
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' })
  const [pwMsg, setPwMsg] = useState(null)
  const [delPw, setDelPw] = useState('')
  const [delMsg, setDelMsg] = useState(null)

  async function saveProfile(e) {
    e.preventDefault()
    setProfileMsg(null)
    try {
      await updateProfile(profile)
      setProfileMsg({ ok: true, text: 'Saved.' })
    } catch (err) {
      setProfileMsg({ ok: false, text: err.message })
    }
  }

  async function savePassword(e) {
    e.preventDefault()
    setPwMsg(null)
    try {
      await changePassword(pw)
      setPw({ currentPassword: '', newPassword: '' })
      setPwMsg({ ok: true, text: 'Password changed.' })
    } catch (err) {
      setPwMsg({ ok: false, text: err.message })
    }
  }

  async function removeAccount(e) {
    e.preventDefault()
    setDelMsg(null)
    if (!window.confirm('Delete your account and all saved images? This cannot be undone.')) return
    try {
      await deleteAccount(delPw)
      navigate('/')
    } catch (err) {
      setDelMsg({ ok: false, text: err.message })
    }
  }

  return (
    <>
      <form className="form settings-block" onSubmit={saveProfile}>
        <h2>Account</h2>
        <label>
          Username
          <input value={profile.username} onChange={(e) => setProfile({ ...profile, username: e.target.value })} required minLength={2} maxLength={30} />
        </label>
        <label>
          Email
          <input type="email" value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} required />
        </label>
        <Message msg={profileMsg} />
        <button className="btn" type="submit">Save changes</button>
      </form>

      <form className="form settings-block" onSubmit={savePassword}>
        <h2>Password</h2>
        <label>
          Current password
          <input type="password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} required autoComplete="current-password" />
        </label>
        <label>
          New password
          <input type="password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} required minLength={8} autoComplete="new-password" />
        </label>
        <Message msg={pwMsg} />
        <button className="btn" type="submit">Change password</button>
      </form>

      <form className="form settings-block danger" onSubmit={removeAccount}>
        <h2>Delete account</h2>
        <p className="hint">This removes your account, favourites and all saved images.</p>
        <label>
          Password
          <input type="password" value={delPw} onChange={(e) => setDelPw(e.target.value)} required autoComplete="current-password" />
        </label>
        <Message msg={delMsg} />
        <button className="btn" type="submit">Delete my account</button>
      </form>
    </>
  )
}

// ---------- Сторінка профілю ----------
export default function ProfilePage() {
  const { user, loading, logout } = useAuth()
  const [tab, setTab] = useState('favorites') // 'favorites' | 'saved' | 'settings'

  if (loading) return <main className="section"><p className="hint">Loading…</p></main>
  if (!user) return <Navigate to="/login" state={{ from: '/profile' }} replace />

  return (
    <main className="section">
      <div className="profile-head">
        <h1 className="title"><em>{user.username}</em></h1>
        <button className="btn small" onClick={logout}>Log out</button>
      </div>

      <div className="tabs">
        <button className={tab === 'favorites' ? 'tab active' : 'tab'} onClick={() => setTab('favorites')}>Favourites</button>
        <button className={tab === 'saved' ? 'tab active' : 'tab'} onClick={() => setTab('saved')}>Saved images</button>
        <button className={tab === 'settings' ? 'tab active' : 'tab'} onClick={() => setTab('settings')}>Settings</button>
      </div>

      <div className="profile-body">
        {tab === 'favorites' && <FavoritesTab />}
        {tab === 'saved' && <SavedTab />}
        {tab === 'settings' && <SettingsTab />}
      </div>
    </main>
  )
}