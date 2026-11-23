import { useEffect, useState } from 'react'
import useMediaQuery from '../lib/useMediaQuery'

// Спільна розкладка: сцена + панель налаштувань.
//  телефон / низький екран: завжди повний екран (смужка зверху, налаштування шторкою знизу)
//  комп'ютер: поруч зі сценою, з кнопкою "Fullscreen"
export default function Workspace({ title, stage, footer, panel, barActions, onExit }) {
  const forced = useMediaQuery('(max-width: 800px), (max-height: 500px)')
  const narrow = useMediaQuery('(max-width: 800px)')
  const [fullscreen, setFullscreen] = useState(false)
  const [panelOpen, setPanelOpen] = useState(true)

  const immersive = forced || fullscreen
  const hidden = immersive && !panelOpen

  // На телефоні налаштування спочатку закриті, щоб модель було видно повністю
  useEffect(() => {
    setPanelOpen(!narrow)
  }, [narrow])

  // У повноекранному режимі: блокуємо прокрутку сторінки, Esc виходить
  useEffect(() => {
    if (!immersive) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e) => {
      if (e.key === 'Escape' && !forced) setFullscreen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener('keydown', onKey)
    }
  }, [immersive, forced])

  const leave = () => (forced ? onExit?.() : setFullscreen(false))

  const classes = ['workspace']
  if (immersive) classes.push('immersive')
  if (hidden) classes.push('panel-closed')

  return (
    <div className={classes.join(' ')}>
      {immersive && (
        <header className="ws-bar">
          <button className="ws-btn" onClick={leave} aria-label={forced ? 'Back' : 'Exit fullscreen'}>
            {forced ? '←' : '✕'}
          </button>
          <span className="ws-title">{title}</span>
          <div className="ws-actions">
            {barActions}
            <button className={panelOpen ? 'ws-btn active' : 'ws-btn'} onClick={() => setPanelOpen(!panelOpen)}>
              Settings
            </button>
          </div>
        </header>
      )}

      <div className="ws-stage">
        <div className="ws-stage-main">
          {stage}
          {!immersive && (
            <button className="btn small ws-expand" onClick={() => setFullscreen(true)}>
              Fullscreen
            </button>
          )}
        </div>
        {footer && <div className="ws-footer">{footer}</div>}
      </div>

      {/* Панель завжди існує (її налаштування не скидаються), у закритому стані просто прихована */}
      <aside className={hidden ? 'panel ws-panel hidden' : 'panel ws-panel'}>{panel}</aside>
    </div>
  )
}