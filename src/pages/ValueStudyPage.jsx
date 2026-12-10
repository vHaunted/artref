import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import ColorAnalysisPanel from '../components/ColorAnalysisPanel'
import Workspace from '../components/Workspace'
import { gaussianBlur } from '../algorithms/blur'
import { flipImage } from '../algorithms/flip'
import { samplePixel } from '../algorithms/colorPicker'
import { drawGrid } from '../lib/grid'
import { useAuth } from '../lib/AuthContext'
import { api } from '../lib/api'

const MAX_SIDE = 1600
const MAX_BLUR = 0.04 // 100% на повзунку Squint = розмиття на 4% довшої сторони зображення
const DEFAULTS = { squint: 0, gray: false, limit: false, tones: 5, contrast: 0, brightness: 0 }
const GRID_DEFAULTS = { enabled: false, cols: 6, diagonals: false, labels: true, color: '#ffffff', opacity: 0.7 }
const GRID_COLORS = [
  ['#ffffff', 'White'],
  ['#000000', 'Black'],
  ['#e8b84b', 'Yellow'],
  ['#ff4d4d', 'Red'],
]

// A lookup table: for every brightness 0-255, what it becomes after our edits
function buildLut(s) {
  const f = (259 * (s.contrast + 255)) / (255 * (259 - s.contrast))
  const lut = new Uint8ClampedArray(256)
  for (let v = 0; v < 256; v++) {
    let x = f * (v + s.brightness - 128) + 128
    x = Math.min(255, Math.max(0, x))
    if (s.limit) x = (Math.round((x / 255) * (s.tones - 1)) * 255) / (s.tones - 1)
    lut[v] = x
  }
  return lut
}

function processImage(src, s) {
  const lut = buildLut(s)
  const out = new ImageData(src.width, src.height)
  const a = src.data
  const b = out.data
  for (let i = 0; i < a.length; i += 4) {
    if (s.gray) {
      const y = Math.round(0.2126 * a[i] + 0.7152 * a[i + 1] + 0.0722 * a[i + 2])
      b[i] = b[i + 1] = b[i + 2] = lut[y]
    } else {
      b[i] = lut[a[i]]
      b[i + 1] = lut[a[i + 1]]
      b[i + 2] = lut[a[i + 2]]
    }
    b[i + 3] = a[i + 3]
  }
  return out
}

function Slider({ label, value, min, max, step = 1, unit = '', disabled = false, onChange }) {
  return (
    <label className="field">
      <span>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} disabled={disabled} onChange={(e) => onChange(Number(e.target.value))} />
      <output>{value}{unit}</output>
    </label>
  )
}

export default function ValueStudyPage() {
  const { user } = useAuth()

  const [image, setImage] = useState(null)
  const [s, setS] = useState(DEFAULTS)
  const [grid, setGrid] = useState(GRID_DEFAULTS)
  const [mode, setMode] = useState('value') // 'value' | 'color' | 'grid'
  const [source, setSource] = useState('edited') // what Color Analysis looks at
  const [peek, setPeek] = useState(false)
  const [flipH, setFlipH] = useState(false)
  const [flipV, setFlipV] = useState(false)
  const [picker, setPicker] = useState(false)
  const [point, setPoint] = useState(null) // where the eyedropper was clicked
  const [copied, setCopied] = useState(false)
  const [message, setMessage] = useState('')

  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [saveError, setSaveError] = useState('')

  const fileInput = useRef()
  const originalCanvas = useRef()
  const resultCanvas = useRef()
  const gridCanvas = useRef()

  const set = (key, value) => setS((prev) => ({ ...prev, [key]: value }))
  const setGridValue = (key, value) => setGrid((prev) => ({ ...prev, [key]: value }))

  async function loadBlob(blob) {
    try {
      const bmp = await createImageBitmap(blob)
      const scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height))
      const w = Math.round(bmp.width * scale)
      const h = Math.round(bmp.height * scale)
      const c = document.createElement('canvas')
      c.width = w
      c.height = h
      const ctx = c.getContext('2d', { willReadFrequently: true })
      ctx.drawImage(bmp, 0, 0, w, h)
      setImage({ w, h, data: ctx.getImageData(0, 0, w, h) })
      setFlipH(false)
      setFlipV(false)
      setPoint(null)
      setMessage('')
    } catch {
      setMessage('Could not read this file. Try a PNG or JPG image.')
    }
  }

  async function pasteFromClipboard() {
    try {
      const items = await navigator.clipboard.read()
      for (const item of items) {
        const type = item.types.find((t) => t.startsWith('image/'))
        if (type) {
          loadBlob(await item.getType(type))
          return
        }
      }
      setMessage('No image found in the clipboard.')
    } catch {
      setMessage('Clipboard access was blocked. Click on the page and press Ctrl+V (Cmd+V on Mac) instead.')
    }
  }

    // The edited image together with the grid (if it is switched on), on one canvas
  function renderExport() {
    const out = document.createElement('canvas')
    out.width = image.w
    out.height = image.h
    const ctx = out.getContext('2d')
    ctx.drawImage(resultCanvas.current, 0, 0)
    drawGrid(ctx, image.w, image.h, grid)
    return out
  }

  function download() {
    const a = document.createElement('a')
    a.href = renderExport().toDataURL('image/png')
    a.download = 'value-study.png'
    a.click()
  }

  // Save the same picture to the user's profile, together with the settings it was made with
  async function saveToProfile() {
    if (saving) return
    setSaving(true)
    setSaveError('')
    try {
      const blob = await new Promise((resolve) => renderExport().toBlob(resolve, 'image/webp', 0.9))
      if (!blob) throw new Error('Could not prepare the image.')
      const form = new FormData()
      form.append('image', blob, blob.type === 'image/png' ? 'study.png' : 'study.webp')
      form.append('kind', 'analysis')
      form.append('settings', JSON.stringify({ ...s, flipH, flipV, grid: grid.enabled ? grid : null }))
      await api('/images', { method: 'POST', form })
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    } catch (e) {
      setSaveError(e.message)
    } finally {
      setSaving(false)
    }
  }

  // Ctrl+V / Cmd+V anywhere on the page
  useEffect(() => {
    const onPaste = (e) => {
      const item = [...(e.clipboardData?.items ?? [])].find((i) => i.type.startsWith('image/'))
      if (item) {
        e.preventDefault()
        loadBlob(item.getAsFile())
      }
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [])

  // Hold the O key to see the original
  useEffect(() => {
    const down = (e) => { if ((e.key === 'o' || e.key === 'O') && !e.repeat) setPeek(true) }
    const up = (e) => { if (e.key === 'o' || e.key === 'O') setPeek(false) }
    const blur = () => setPeek(false)
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', blur)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', blur)
    }
  }, [])

  // Step 0: mirror / flip. Everything below works with this (possibly mirrored) image.
  const base = useMemo(() => (image ? flipImage(image.data, flipH, flipV) : null), [image, flipH, flipV])

  // Draw the untouched original (bottom canvas)
  useEffect(() => {
    if (!base) return
    originalCanvas.current.getContext('2d').putImageData(base, 0, 0)
  }, [base])

  // Step 1: Squint (blur). Recalculated only when the Squint slider moves.
  const deferredSquint = useDeferredValue(s.squint)
  const blurred = useMemo(() => {
    if (!base) return null
    const sigma = (deferredSquint / 100) * MAX_BLUR * Math.max(base.width, base.height)
    return gaussianBlur(base, sigma)
  }, [base, deferredSquint])

  // Step 2: tones, contrast, brightness on top of the blurred image
  const processed = useMemo(() => (blurred ? processImage(blurred, s) : null), [blurred, s])

  // Draw the edited image (top canvas)
  useEffect(() => {
    if (!processed) return
    resultCanvas.current.getContext('2d').putImageData(processed, 0, 0)
  }, [processed])

  // Draw the grid (overlay canvas)
  useEffect(() => {
    if (!image) return
    const ctx = gridCanvas.current.getContext('2d')
    ctx.clearRect(0, 0, image.w, image.h)
    drawGrid(ctx, image.w, image.h, grid)
  }, [image, grid])

  const peekProps = {
    onPointerDown: () => setPeek(true),
    onPointerUp: () => setPeek(false),
    onPointerLeave: () => setPeek(false),
    onPointerCancel: () => setPeek(false),
    onContextMenu: (e) => e.preventDefault(),
  }

  // The original is shown while peeking, or in Color Analysis when "Original" is the source
  const colorOnOriginal = mode === 'color' && source === 'original'
  const showOriginal = peek || colorOnOriginal

  // Eyedropper: reads the pixel from whatever image is currently shown
  const shown = showOriginal ? base : processed
  const picked = useMemo(() => (point && shown ? samplePixel(shown, point.x, point.y) : null), [point, shown])

  function handlePick(e) {
    if (!picker) return
    const rect = e.currentTarget.getBoundingClientRect()
    const x = Math.floor(((e.clientX - rect.left) / rect.width) * image.w)
    const y = Math.floor(((e.clientY - rect.top) / rect.height) * image.h)
    setPoint({ x: Math.min(image.w - 1, Math.max(0, x)), y: Math.min(image.h - 1, Math.max(0, y)) })
  }

  async function copyHex() {
    try {
      await navigator.clipboard.writeText(picked.hex.toUpperCase())
      setCopied(true)
      setTimeout(() => setCopied(false), 1200)
    } catch {
      setMessage('Could not copy to the clipboard.')
    }
  }

  return (
    <main
      className="section"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault()
        const file = e.dataTransfer.files[0]
        if (file && file.type.startsWith('image/')) loadBlob(file)
      }}
    >
      <h1 className="title"><em>Value Study</em></h1>
      <p className="lead">Simplify an image into light, middle and dark values, or explore its colours.</p>

      <input
        ref={fileInput}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const file = e.target.files[0]
          if (file) loadBlob(file)
          e.target.value = ''
        }}
      />

      {!image && (
        <div className="dropzone">
          <p>Drop an image here, press Ctrl+V (Cmd+V) to paste, or choose an option:</p>
          <div className="chips">
            <button className="btn" onClick={() => fileInput.current.click()}>Upload image</button>
            <button className="btn" onClick={pasteFromClipboard}>Paste from clipboard</button>
          </div>
        </div>
      )}

      {image && (
        <Workspace
          title="Value Study"
          onExit={() => setImage(null)}
          barActions={
            <>
              <button className="ws-btn" title="Hold to see the original" {...peekProps}>Original</button>
              <button className={picker ? 'ws-btn active' : 'ws-btn'} onClick={() => setPicker(!picker)}>Pick</button>
            </>
          }
          stage={
            <div className="value-view">
              <div className={picker ? 'value-stack picking' : 'value-stack'} onClick={handlePick}>
                <canvas ref={originalCanvas} width={image.w} height={image.h} />
                <canvas ref={resultCanvas} width={image.w} height={image.h} className={showOriginal ? 'is-hidden' : ''} />
                <canvas ref={gridCanvas} width={image.w} height={image.h} className="grid-canvas" />
                {picker && point && (
                  <span
                    className="pick-marker"
                    style={{ left: `${((point.x + 0.5) / image.w) * 100}%`, top: `${((point.y + 0.5) / image.h) * 100}%` }}
                  />
                )}
              </div>

              {peek && <span className="badge">Original</span>}

              {picker && (
                <div className="picked-card">
                  {picked ? (
                    <>
                      <span className="swatch-chip" style={{ background: picked.hex }} />
                      <span>
                        <b>{picked.hex.toUpperCase()}</b>
                        <small>rgb({picked.rgb.join(', ')}) · Value {picked.value.toFixed(1)}/10</small>
                      </span>
                      <button className="btn small" onClick={copyHex}>{copied ? 'Copied' : 'Copy'}</button>
                    </>
                  ) : (
                    <small>Click on the image to pick a colour.</small>
                  )}
                </div>
              )}
            </div>
          }
          panel={
            <>
              <div className="tabs">
                <button className={mode === 'value' ? 'tab active' : 'tab'} onClick={() => setMode('value')}>Value</button>
                <button className={mode === 'color' ? 'tab active' : 'tab'} onClick={() => setMode('color')}>Color</button>
                <button className={mode === 'grid' ? 'tab active' : 'tab'} onClick={() => setMode('grid')}>Grid</button>
              </div>

              {mode === 'value' && (
                <>
                  <h3>Adjust</h3>

                  <Slider label="Squint" value={s.squint} min={0} max={100} step={2} unit="%" onChange={(v) => set('squint', v)} />
                  <p className="hint">Squint blurs the small details, so only the big shapes remain.</p>

                  <div className="chips">
                    <button className={s.gray ? 'btn small active' : 'btn small'} onClick={() => set('gray', !s.gray)}>Black &amp; white</button>
                    <button className={s.limit ? 'btn small active' : 'btn small'} onClick={() => set('limit', !s.limit)}>Limit tones</button>
                  </div>

                  <Slider label="Tones" value={s.tones} min={2} max={12} disabled={!s.limit} onChange={(v) => set('tones', v)} />
                  {s.limit && (
                    <div className="tone-strip">
                      {Array.from({ length: s.tones }, (_, i) => {
                        const v = Math.round((i * 255) / (s.tones - 1))
                        return <span key={i} style={{ background: `rgb(${v},${v},${v})` }} />
                      })}
                    </div>
                  )}

                  <Slider label="Contrast" value={s.contrast} min={-100} max={100} onChange={(v) => set('contrast', v)} />
                  <Slider label="Brightness" value={s.brightness} min={-100} max={100} onChange={(v) => set('brightness', v)} />

                  <button className="btn small" onClick={() => setS(DEFAULTS)}>Reset settings</button>
                </>
              )}

              {mode === 'color' && (
                <ColorAnalysisPanel
                  imageData={source === 'edited' ? processed : base}
                  source={source}
                  onSourceChange={setSource}
                />
              )}

              {mode === 'grid' && (
                <>
                  <h3>Grid</h3>
                  <div className="chips">
                    <button className={grid.enabled ? 'btn small active' : 'btn small'} onClick={() => setGridValue('enabled', !grid.enabled)}>Show grid</button>
                    <button className={grid.diagonals ? 'btn small active' : 'btn small'} onClick={() => setGridValue('diagonals', !grid.diagonals)}>Diagonals</button>
                    <button className={grid.labels ? 'btn small active' : 'btn small'} onClick={() => setGridValue('labels', !grid.labels)}>Labels</button>
                  </div>

                  <Slider label="Columns" value={grid.cols} min={2} max={16} onChange={(v) => setGridValue('cols', v)} />
                  <Slider label="Opacity" value={Math.round(grid.opacity * 100)} min={10} max={100} step={5} unit="%" onChange={(v) => setGridValue('opacity', v / 100)} />

                  <div className="chips">
                    {GRID_COLORS.map(([value, name]) => (
                      <button
                        key={value}
                        className={grid.color === value ? 'swatch-btn active' : 'swatch-btn'}
                        style={{ background: value }}
                        title={name}
                        aria-label={name}
                        onClick={() => setGridValue('color', value)}
                      />
                    ))}
                  </div>

                  <p className="hint">Cells are square, so the last row may be cut off. The grid is included in the downloaded image.</p>
                </>
              )}

              <h3>Tools</h3>
              <div className="chips">
                <button className={picker ? 'btn small active' : 'btn small'} onClick={() => setPicker(!picker)}>Eyedropper</button>
                <button className={flipH ? 'btn small active' : 'btn small'} onClick={() => { setFlipH(!flipH); setPoint(null) }}>Mirror ↔</button>
                <button className={flipV ? 'btn small active' : 'btn small'} onClick={() => { setFlipV(!flipV); setPoint(null) }}>Flip ↕</button>
              </div>

              {!colorOnOriginal && <button className="btn peek-dup" {...peekProps}>Hold to see original (O)</button>}

            {/* DOWNLOAD ============================== */}
              <div className="chips">
                <button className="btn small" onClick={download}>Download PNG</button>
                {user && (
                  <button className="btn small" onClick={saveToProfile} disabled={saving}>
                    {saved ? 'Saved ✓' : saving ? 'Saving…' : 'Save to profile'}
                  </button>
                )}
                <button className="btn small" onClick={() => fileInput.current.click()}>Upload another</button>
                <button className="btn small" onClick={pasteFromClipboard}>Paste another</button>
              </div>
              {!user && (
                <p className="hint">
                  <a href="/login" target="_blank" rel="noreferrer">Log in</a> to save this image to your profile.
                </p>
              )}
              {saveError && <p className="form-msg error">{saveError}</p>}
            </>
          }
        />
      )}

      {message && <p className="hint">{message}</p>}
    </main>
  )
}