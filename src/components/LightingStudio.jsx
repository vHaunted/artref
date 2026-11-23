import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Canvas, useThree } from '@react-three/fiber'
import { Line, Grid, OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import ModelObject, { FLOOR_Y } from './ModelObject'
import ModelCredit from './ModelCredit'
import Workspace from './Workspace'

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
const DEFAULT_SETTINGS = { ambient: 0.15, shadows: true, ground: false, neutral: true, wireframe: false, opacity: 1, lineWidth: 3, grid: false, gridCell: 0.5, bg: '#efece0' }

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

// A small ball you can drag around the model
function LightHandle({ light, selected, onSelect, onMove, onDragChange }) {
  const sphere = useMemo(() => new THREE.Sphere(new THREE.Vector3(), R), [])
  const hit = useMemo(() => new THREE.Vector3(), [])
  const dragging = useRef(false)
  const pos = toPosition(light.az, light.el)

  return (
    <group>
      {/* <Line points={[pos, [0, 0, 0]]} color={light.color} lineWidth={1} /> */}
      <mesh
        position={pos}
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

function Slider({ label, value, min, max, step, unit = '', onChange }) {
  return (
    <label className="field">
      <span>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
      <output>{Math.round(value * 10) / 10}{unit}</output>
    </label>
  )
}

export default function LightingStudio({ model }) {
  const navigate = useNavigate()

  // models that stand on the floor get the ground plane switched on from the start
  const initialSettings = { ...DEFAULT_SETTINGS, ground: Boolean(model.onFloor) }

  const [lights, setLights] = useState(() => makeLights(DEFAULT_SETUP))
  const [selectedId, setSelectedId] = useState(null)
  const [dragging, setDragging] = useState(false)
  const [s, setS] = useState(initialSettings)
  const [seed, setSeed] = useState(newSeed)
  const controls = useRef()

  const active = lights.find((l) => l.id === selectedId) ?? lights[0]

  const update = (id, patch) => setLights((ls) => ls.map((l) => (l.id === id ? { ...l, ...patch } : l)))
  const setting = (key, value) => setS((prev) => ({ ...prev, [key]: value }))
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

  const stage = (
    <div className="viewer">
      <Canvas shadows camera={{ position: [0, 1.5, 9], fov: 40 }}>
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

        {s.ground && (
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, FLOOR_Y - 0.002, 0]} receiveShadow>
            <planeGeometry args={[30, 30]} />
            <meshStandardMaterial color="#d9d4c7" roughness={1} />
          </mesh>
        )}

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
        <button className={s.ground ? 'btn small active' : 'btn small'} onClick={() => setting('ground', !s.ground)}>Ground</button>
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

      <div className="chips">
        <button className="btn small" onClick={() => controls.current?.reset()}>Reset camera</button>
        <button className="btn small" onClick={resetAll}>Reset all</button>
      </div>
    </>
  )

  return (
    <Workspace
      title={model.name}
      onExit={() => navigate('/explore')}
      barActions={model.composition && <button className="ws-btn" onClick={randomise}>Randomise</button>}
      stage={stage}
      footer={<ModelCredit model={model} />}
      panel={panel}
    />
  )
}