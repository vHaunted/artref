import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Canvas, useThree } from '@react-three/fiber'
import { Line, Grid, OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import ModelObject, { FLOOR_Y } from './ModelObject'
import ModelCredit from './ModelCredit'
import Workspace from './Workspace'
import ToneFilter, { HANDLE_LAYER, TONE_DEFAULTS, isToneActive } from './ToneFilter'
import { useAuth } from '../lib/AuthContext'
import { api } from '../lib/api'

const R = 3.4          // radius of the light sphere around the model
const MAX_LIGHTS = 4

let counter = 0
const uid = () => ++counter
const newSeed = () => Math.floor(Math.random() * 1e9)

// angles (degrees) -> point on the sphere
const toPosition = (az, el) => {
  const a = (az * Math.PI) / 180
  const e = (el * Math.PI) / 180
  return [R * Math.cos(e) * Math.sin(a), R * Math.sin(e), R * Math.cos(e) * Math.cos(a)]
}

// point on the sphere -> angles (degrees)
const toAngles = (p) => ({
  az: (Math.atan2(p.x, p.z) * 180) / Math.PI,
  el: (Math.asin(THREE.MathUtils.clamp(p.y / R, -1, 1)) * 180) / Math.PI,
})

const DEFAULT_SETUP = [{ az: -40, el: 35, intensity: 3.5 }]
const DEFAULT_SETTINGS = { ambient: 0.15, shadows: false, ground: false, neutral: true, wireframe: false, opacity: 1, lineWidth: 3, grid: false, gridCell: 0.5, bg: '#efece0', ...TONE_DEFAULTS }

const PRESETS = {
  Rembrandt: [{ az: -45, el: 40, intensity: 4 }, { az: 70, el: 5, intensity: 0.6 }],
  Split: [{ az: -90, el: 0, intensity: 4 }],
  Butterfly: [{ az: 0, el: 55, intensity: 4 }],
  'Rim light': [{ az: 150, el: 25, intensity: 4 }, { az: -150, el: 25, intensity: 4 }],
  'Top down': [{ az: 0, el: 85, intensity: 4 }],
  'Under light': [{ az: 0, el: -45, intensity: 3.5 }],
}

const makeLights = (list) => list.map((l) => ({ id: uid(), on: true, color: '#fff1d6', ...l }))

// Підбирає відстань камери під пропорції екрана, щоб сфера зі світлом
// завжди була видна (особливо на вузьких портретних екранах телефонів).
function FitCamera() {
  const { camera, size } = useThree()
  const controls = useThree((state) => state.controls)

  useEffect(() => {
    const halfHeight = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2)
    const aspect = size.width / size.height
    const radius = R * 0.85 + 0.3
    const distance = Math.min(24, Math.max(8.5, radius / halfHeight, radius / (halfHeight * aspect)))
    camera.position.setLength(distance)
    camera.updateProjectionMatrix()
    if (controls) controls.saveState() // "Reset camera" повертає саме до цього вигляду
  }, [camera, controls, size.width, size.height])

  return null
}

// Ручки світла лежать на окремому шарі (щоб фільтр тональностей їх не чіпав),
// а камера має бачити обидва шари
function SeeHandles() {
  const camera = useThree((state) => state.camera)
  useEffect(() => {
    camera.layers.enable(HANDLE_LAYER)
  }, [camera])
  return null
}

// A small ball you can drag around the model
function LightHandle({ light, selected, hidden, onSelect, onMove, onDragChange }) {
  const sphere = useMemo(() => new THREE.Sphere(new THREE.Vector3(), R), [])
  const hit = useMemo(() => new THREE.Vector3(), [])
  const dragging = useRef(false)
  const pos = toPosition(light.az, light.el)

  return (
    <group>
      {/* <Line points={[pos, [0, 0, 0]]} color={light.color} lineWidth={1} /> */}
      <mesh
        position={pos}
        layers={HANDLE_LAYER}
        visible={!hidden}
        scale={selected ? 0.5 : 1}
        onPointerOver={() => (document.body.style.cursor = 'grab')}
        onPointerOut={() => (document.body.style.cursor = 'auto')}
        onPointerDown={(e) => {
          e.stopPropagation()
          e.target.setPointerCapture(e.pointerId)
          dragging.current = true
          onSelect(light.id)
          onDragChange(true)
        }}
        onPointerMove={(e) => {
          if (!dragging.current) return
          if (e.ray.intersectSphere(sphere, hit)) onMove(light.id, toAngles(hit))
        }}
        onPointerUp={(e) => {
          dragging.current = false
          e.target.releasePointerCapture(e.pointerId)
          onDragChange(false)
        }}
      >
        <sphereGeometry args={[0.2, 24, 24]} />
        <meshBasicMaterial color={light.color} transparent opacity={light.on ? 1 : 0.25} />
      </mesh>
    </group>
  )
}

function Slider({ label, value, min, max, step, unit = '', disabled = false, onChange }) {
  return (
    <label className="field">
      <span>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} disabled={disabled} onChange={(e) => onChange(Number(e.target.value))} />
      <output>{Math.round(value * 10) / 10}{unit}</output>
    </label>
  )
}

// Чекаємо n кадрів анімації (щоб сцена встигла перемалюватись)
const nextFrames = (n) =>
  new Promise((resolve) => {
    const step = (left) => (left === 0 ? resolve() : requestAnimationFrame(() => step(left - 1)))
    step(n)
  })

// Знімок canvas у стиснений WebP (не більше 1600 px по довшій стороні)
function canvasToBlob(canvas, maxSide = 1600) {
  const scale = Math.min(1, maxSide / Math.max(canvas.width, canvas.height))
  const out = document.createElement('canvas')
  out.width = Math.round(canvas.width * scale)
  out.height = Math.round(canvas.height * scale)
  out.getContext('2d').drawImage(canvas, 0, 0, out.width, out.height)
    return new Promise((resolve) => out.toBlob(resolve, 'image/png'))
}

export default function LightingStudio({ model }) {
  const navigate = useNavigate()
  const { user } = useAuth()

  // models that stand on the floor get the ground plane switched on from the start
  const initialSettings = { ...DEFAULT_SETTINGS, ground: Boolean(model.onFloor) }

  const [lights, setLights] = useState(() => makeLights(DEFAULT_SETUP))
  const [selectedId, setSelectedId] = useState(null)
  const [dragging, setDragging] = useState(false)
  const [s, setS] = useState(initialSettings)
  const [seed, setSeed] = useState(newSeed)
  const [peek, setPeek] = useState(false) // тримаємо кнопку, щоб побачити оригінал без фільтра
  const controls = useRef()
  const glRef = useRef() // рендерер three.js, потрібен для знімка сцени
  const [handlesHidden, setHandlesHidden] = useState(false) // на час знімка ручки світла ховаємо
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [saveError, setSaveError] = useState('')

  const active = lights.find((l) => l.id === selectedId) ?? lights[0]

  const update = (id, patch) => setLights((ls) => ls.map((l) => (l.id === id ? { ...l, ...patch } : l)))
  const setting = (key, value) => setS((prev) => ({ ...prev, [key]: value }))
  const toneActive = isToneActive(s)
  const randomise = () => setSeed(newSeed())

  const addLight = () => {
    if (lights.length >= MAX_LIGHTS) return
    const [light] = makeLights([{ az: 40, el: 30, intensity: 2.5 }])
    setLights([...lights, light])
    setSelectedId(light.id)
  }
  const removeLight = (id) => setLights(lights.filter((l) => l.id !== id))
  const applyPreset = (list) => {
    setLights(makeLights(list))
    setSelectedId(null)
  }
  const resetAll = () => {
    applyPreset(DEFAULT_SETUP)
    setS(initialSettings)
    controls.current?.reset()
  }

  // Зберегти поточний вигляд моделі (зі світлом і тональностями) у профіль як зображення
  async function saveToProfile() {
    if (!glRef.current || saving) return
    setSaving(true)
    setSaveError('')
    setHandlesHidden(true)
    try {
      await nextFrames(3)
      const blob = await canvasToBlob(glRef.current.domElement)
      if (!blob) throw new Error('Could not take a picture of the scene.')
      const form = new FormData()
      form.append('image', blob, blob.type === 'image/png' ? 'model.png' : 'model.webp')
      form.append('kind', 'model')
      form.append('modelId', model.id)
      form.append('title', model.name.slice(0, 80))
      form.append(
        'settings',
        JSON.stringify({
          lights: lights.map(({ az, el, intensity, color, on }) => ({ az, el, intensity, color, on })),
          scene: s,
          seed,
        })
      )
      await api('/images', { method: 'POST', form })
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    } catch (e) {
      setSaveError(e.message)
    } finally {
      setHandlesHidden(false)
      setSaving(false)
    }
  }

  // keys: 1-4 switch lights on/off, R randomises compositions
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'r' || e.key === 'R') {
        if (model.composition) randomise()
        return
      }
      const i = Number(e.key) - 1
      if (i >= 0 && i < lights.length) update(lights[i].id, { on: !lights[i].on })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [lights, model])

  // O (тримати): показати оригінал, як у Reference Analysis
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

  const peekProps = {
    onPointerDown: () => setPeek(true),
    onPointerUp: () => setPeek(false),
    onPointerLeave: () => setPeek(false),
    onPointerCancel: () => setPeek(false),
    onContextMenu: (e) => e.preventDefault(),
  }

  const stage = (
    <div className="viewer">
      <Canvas
        shadows
        gl={{ preserveDrawingBuffer: true }}
        onCreated={({ gl }) => { glRef.current = gl }}
        camera={{ position: [0, 1.5, 9], fov: 40 }}
      >
        <color attach="background" args={[s.bg]} />
        <ambientLight intensity={s.ambient} />

        {lights.map((l) => (
          <directionalLight
            key={l.id}
            position={toPosition(l.az, l.el)}
            color={l.color}
            intensity={l.on ? l.intensity : 0}
            castShadow={s.shadows}
            shadow-mapSize={[1024, 1024]}
            shadow-bias={-0.0004}
            shadow-normalBias={0.02}
          />
        ))}

        <Suspense fallback={null}>
          <ModelObject
            model={model}
            wireframe={s.wireframe}
            neutral={s.neutral}
            seed={seed}
            opacity={s.opacity}
            lineWidth={s.lineWidth}
          />
        </Suspense>

        {s.grid && (
          <Grid
            position={[0, FLOOR_Y + 0.002, 0]}
            infiniteGrid
            cellSize={s.gridCell}
            cellThickness={0.8}
            cellColor="#8a8a85"
            sectionSize={s.gridCell * 4}
            sectionThickness={1.4}
            sectionColor="#e8b84b"
            fadeDistance={28}
            fadeStrength={1.5}
          />
        )}

        {lights.map((l) => (
          <LightHandle
            key={l.id}
            light={l}
            selected={l.id === active?.id}
            hidden={handlesHidden}
            onSelect={setSelectedId}
            onMove={(id, angles) => update(id, angles)}
            onDragChange={setDragging}
          />
        ))}

        <OrbitControls
          makeDefault
          ref={controls}
          enabled={!dragging}
          enablePan={true}
          enableDamping
          minDistance={1}
          maxDistance={30}
        />
        <FitCamera />
        <SeeHandles />
        {toneActive && <ToneFilter tone={peek ? TONE_DEFAULTS : s} bg={s.bg} />}
      </Canvas>
    </div>
  )

  const panel = (
    <>
      {model.composition && (
        <button className="btn rand-dup" onClick={randomise}>Randomise (R)</button>
      )}

      <div className="panel-row">
        <h3>Lights</h3>
        <button className="btn small" onClick={addLight} disabled={lights.length >= MAX_LIGHTS}>+ Add light</button>
      </div>

      {lights.map((l, i) => {
        const open = l.id === active?.id
        return (
          <div key={l.id} className={open ? 'light-card open' : 'light-card'} onClick={() => setSelectedId(l.id)}>
            <div className="light-head">
              <span className="swatch" style={{ background: l.color }} />
              <span className="grow">Light {i + 1}</span>
              <button
                className={l.on ? 'btn small active' : 'btn small'}
                onClick={(e) => { e.stopPropagation(); update(l.id, { on: !l.on }) }}
              >
                {l.on ? 'On' : 'Off'}
              </button>
              <button className="btn small" onClick={(e) => { e.stopPropagation(); removeLight(l.id) }}>✕</button>
          
            </div>

            {open && (
              <div className="light-body">
                <Slider label="Intensity" value={l.intensity} min={0} max={8} step={0.1} onChange={(v) => update(l.id, { intensity: v })} />
                <Slider label="Azimuth" value={l.az} min={-180} max={180} step={1} unit="°" onChange={(v) => update(l.id, { az: v })} />
                <Slider label="Elevation" value={l.el} min={-90} max={90} step={1} unit="°" onChange={(v) => update(l.id, { el: v })} />
                <label className="field">
                  <span>Color</span>
                  <input type="color" value={l.color} onChange={(e) => update(l.id, { color: e.target.value })} />
                </label>
              </div>
            )}
          </div>
        )
      })}

      <h3>Presets</h3>
      <div className="chips">
        {Object.entries(PRESETS).map(([name, list]) => (
          <button key={name} className="btn small" onClick={() => applyPreset(list)}>{name}</button>
        ))}
      </div>

      <h3>Scene</h3>
      <Slider label="Ambient" value={s.ambient} min={0} max={1} step={0.01} onChange={(v) => setting('ambient', v)} />
      <Slider label="Surface" value={Math.round(s.opacity * 100)} min={0} max={100} step={5} unit="%" onChange={(v) => setting('opacity', v / 100)} />
      {model.composition && (
        <Slider label="Lines" value={s.lineWidth} min={1} max={10} step={0.5} unit="px" onChange={(v) => setting('lineWidth', v)} />
      )}
      <div className="chips">
        <button className={s.shadows ? 'btn small active' : 'btn small'} onClick={() => setting('shadows', !s.shadows)}>Shadows</button>
        <button className={s.neutral ? 'btn small active' : 'btn small'} onClick={() => setting('neutral', !s.neutral)}>Neutral material</button>
        <button className={s.wireframe ? 'btn small active' : 'btn small'} onClick={() => setting('wireframe', !s.wireframe)}>Wireframe</button>
        <button className={s.grid ? 'btn small active' : 'btn small'} onClick={() => setting('grid', !s.grid)}>Perspective grid</button>
      </div>
      
      {s.grid && (
        <Slider label="Grid cell" value={s.gridCell} min={0.25} max={2} step={0.25} onChange={(v) => setting('gridCell', v)} />
      )}

      <label className="field">
        <span>Background</span>
        <input type="color" value={s.bg} onChange={(e) => setting('bg', e.target.value)} />
      </label>

      <h3>Tones</h3>
      <div className="chips">
        <button className={s.gray ? 'btn small active' : 'btn small'} onClick={() => setting('gray', !s.gray)}>Black &amp; white</button>
        <button className={s.limit ? 'btn small active' : 'btn small'} onClick={() => setting('limit', !s.limit)}>Limit tones</button>
      </div>
      <Slider label="Tones" value={s.tones} min={2} max={12} step={1} disabled={!s.limit} onChange={(v) => setting('tones', v)} />
      {s.limit && (
        <div className="tone-strip">
          {Array.from({ length: s.tones }, (_, i) => {
            const v = Math.round((i * 255) / (s.tones - 1))
            return <span key={i} style={{ background: `rgb(${v},${v},${v})` }} />
          })}
        </div>
      )}
      <Slider label="Contrast" value={s.contrast} min={-100} max={100} step={1} onChange={(v) => setting('contrast', v)} />
      <Slider label="Brightness" value={s.brightness} min={-100} max={100} step={1} onChange={(v) => setting('brightness', v)} />
      <div className="chips">
        {toneActive && <button className="btn small" {...peekProps}>Hold to see original (O)</button>}
        <button className="btn small" onClick={() => setS((prev) => ({ ...prev, ...TONE_DEFAULTS }))}>Reset tones</button>
      </div>
      <div className="chips">
        <button className="btn small" onClick={() => controls.current?.reset()}>Reset camera</button>
        <button className="btn small" onClick={resetAll}>Reset all</button>
      </div>

      {user ? (
        <button className="btn small" onClick={saveToProfile} disabled={saving}>
          {saved ? 'Saved ✓' : saving ? 'Saving…' : 'Save to profile'}
        </button>
      ) : (
        <p className="hint">
          <a href="/login" target="_blank" rel="noreferrer">Log in</a> to save this view to your profile.
        </p>
      )}
      {saveError && <p className="form-msg error">{saveError}</p>}
    </>
  )

  return (
    <Workspace
      title={model.name}
      onExit={() => navigate('/explore')}
      barActions={(
        <>
          {toneActive && <button className="ws-btn" title="Hold to see the original" {...peekProps}>Original</button>}
          {model.composition && <button className="ws-btn" onClick={randomise}>Randomise</button>}
        </>
      )}
      stage={stage}
      footer={<ModelCredit model={model} />}
      panel={panel}
    />
  )
}