import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { extractPalette } from '../algorithms/palette'
import { evaluatePalette } from '../algorithms/paletteMetrics'
import { composeWithPalette } from '../lib/paletteExport'


const POSITIONS = [
  ['top', 'Top'],
  ['bottom', 'Bottom'],
  ['left', 'Left'],
  ['right', 'Right'],
]

export default function ColorAnalysisPanel({ imageData, source, onSourceChange }) {
  const [k, setK] = useState(5)
  const [position, setPosition] = useState('bottom')
  const [labels, setLabels] = useState(true)
  const [proportional, setProportional] = useState(false)
  const deferredK = useDeferredValue(k)
  const preview = useRef()
  const composed = useRef(null)

  // Палітра завжди рахується в просторі Lab: він точніше відповідає сприйняттю кольору оком
  // const palette = useMemo(
  //   () => extractPalette(imageData, deferredK, { space: 'lab' }),
  //   [imageData, deferredK]
  // )

  const [space, setSpace] = useState('lab')

  const palette = useMemo(
    () => extractPalette(imageData, deferredK, { space }),
    [imageData, deferredK, space]
  )

  // Середня різниця між пікселем і найближчим кольором палітри (менше = краще)
  const error = useMemo(
    () => evaluatePalette(imageData, palette.colors),
    [imageData, palette]
  )

  // "Зображення + палітра": будуємо та показуємо маленький попередній перегляд
  useEffect(() => {
    if (palette.colors.length === 0) {
      composed.current = null
      return
    }
    const canvas = composeWithPalette(imageData, palette.colors, { position, labels, proportional })
    composed.current = canvas
    const target = preview.current
    target.width = canvas.width
    target.height = canvas.height
    target.getContext('2d').drawImage(canvas, 0, 0)
  }, [imageData, palette, position, labels, proportional])

  function download() {
    if (!composed.current) return
    const a = document.createElement('a')
    a.href = composed.current.toDataURL('image/png')
    a.download = 'image-with-palette.png'
    a.click()
  }

  return (
    <>
      <h3>Source</h3>
      <div className="chips">
        <button className={source === 'edited' ? 'btn small active' : 'btn small'} onClick={() => onSourceChange('edited')}>
          Edited image
        </button>
        <button className={source === 'original' ? 'btn small active' : 'btn small'} onClick={() => onSourceChange('original')}>
          Original
        </button>
      </div>

      <h3>Palette</h3>
      <label className="field">
        <span>Colours</span>
        <input type="range" min={2} max={10} value={k} onChange={(e) => setK(Number(e.target.value))} />
        <output>{k}</output>
      </label>
      {/* TEMP */}
      <div className="chips">
        <button className={space === 'rgb' ? 'btn small active' : 'btn small'} onClick={() => setSpace('rgb')}>
          RGB
        </button>
        <button className={space === 'lab' ? 'btn small active' : 'btn small'} onClick={() => setSpace('lab')}>
          Lab
        </button>
      </div>

      <div className="swatches">
        {palette.colors.map((c, i) => (
          <div key={`${c.hex}-${i}`} className="swatch-row">
            <span className="swatch-chip" style={{ background: c.hex }} />
            <span>
              <b>{c.hex.toUpperCase()}</b>
              <small>rgb({c.rgb.join(', ')})</small>
            </span>
            <span>{(c.share * 100).toFixed(1)}%</span>
          </div>
        ))}
      </div>

      {/* TEMP */}
      <small>
        Mean ΔE76: {error.deltaE76.toFixed(2)} · ΔE2000: {error.deltaE2000.toFixed(2)}
      </small>

      <h3>Distribution</h3>
      <div className="dist-bar">
        {palette.colors.map((c, i) => (
          <span
            key={`${c.hex}-${i}`}
            style={{ width: `${c.share * 100}%`, background: c.hex }}
            title={`${c.hex.toUpperCase()} · ${(c.share * 100).toFixed(1)}%`}
          />
        ))}
      </div>

      <h3>Save with palette</h3>
      <canvas ref={preview} className="palette-preview" />
      <div className="chips">
        {POSITIONS.map(([id, label]) => (
          <button key={id} className={position === id ? 'btn small active' : 'btn small'} onClick={() => setPosition(id)}>
            {label}
          </button>
        ))}
      </div>
      <div className="chips">
        <button className={labels ? 'btn small active' : 'btn small'} onClick={() => setLabels(!labels)}>HEX codes</button>
        <button className={proportional ? 'btn small active' : 'btn small'} onClick={() => setProportional(!proportional)}>Proportional</button>
      </div>
      <button className="btn" onClick={download}>Download image + palette</button>
    </>
  )
}