import { useEffect, useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { buildComposition } from '../lib/compositions'

// Height of the floor for models that "stand" on the ground
export const FLOOR_Y = -1.2

// Centre the object and scale it to a standard size.
// onFloor = true: the bottom of the object rests exactly on the floor.
function fitToView(object, onFloor) {
  const box = new THREE.Box3().setFromObject(object)
  const size = box.getSize(new THREE.Vector3())
  const center = box.getCenter(new THREE.Vector3())

  object.position.x -= center.x
  object.position.z -= center.z
  object.position.y -= onFloor ? box.min.y : center.y

  const group = new THREE.Group()
  group.add(object)
  group.scale.setScalar(2.4 / Math.max(size.x, size.y, size.z))
  if (onFloor) group.position.y = FLOOR_Y
  return group
}

// Половина висоти кожної фігури: фігура стоїть на підлозі
const HALF_HEIGHT = { cube: 0.8, sphere: 1, cone: 1, cylinder: 1, torus: 1.4 }

function Primitive({ type, color, wireframe }) {
  return (
    <mesh position={[0, FLOOR_Y + HALF_HEIGHT[type], 0]} castShadow receiveShadow>
      {type === 'cube' && <boxGeometry args={[1.6, 1.6, 1.6]} />}
      {type === 'sphere' && <sphereGeometry args={[1, 64, 64]} />}
      {type === 'cone' && <coneGeometry args={[1, 2, 64]} />}
      {type === 'cylinder' && <cylinderGeometry args={[0.9, 0.9, 2, 64]} />}
      {type === 'torus' && <torusGeometry args={[1, 0.4, 32, 100]} />}
      <meshStandardMaterial color={color} wireframe={wireframe} roughness={0.8} />
    </mesh>
  )
}

// Compositions built from code (new arrangement for every seed)
function Composition({ id, seed, color, wireframe, onFloor }) {
  const group = useMemo(() => fitToView(buildComposition(id, seed, color), onFloor), [id, seed, color, onFloor])

  useEffect(() => {
    group.traverse((o) => {
      if (o.isMesh) o.material.wireframe = wireframe
    })
  }, [group, wireframe])

  useEffect(
    () => () =>
      group.traverse((o) => {
        if (o.isMesh) {
          o.geometry.dispose()
          o.material.dispose()
        }
      }),
    [group]
  )

  return <primitive object={group} />
}

// Models from Blender (.glb files)
function GLBModel({ url, wireframe, neutral, onFloor }) {
  const { scene } = useGLTF(url)

  const neutralMaterial = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#d9d4c7', roughness: 0.8 }),
    []
  )

  const model = useMemo(() => {
    const clone = scene.clone(true)
    clone.traverse((obj) => {
      if (obj.isMesh) {
        obj.castShadow = true
        obj.receiveShadow = true
        obj.userData.originalMaterial = obj.material
      }
    })
    return fitToView(clone, onFloor)
  }, [scene, onFloor])

  useEffect(() => {
    model.traverse((obj) => {
      if (!obj.isMesh) return
      obj.material = neutral ? neutralMaterial : obj.userData.originalMaterial
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material]
      mats.forEach((m) => (m.wireframe = wireframe))
    })
  }, [model, wireframe, neutral, neutralMaterial])

  return <primitive object={model} />
}

export default function ModelObject({ model, color = '#d9d4c7', wireframe = false, neutral = false, seed = 1 }) {
  if (model.composition) {
    return <Composition id={model.composition} seed={seed} color={color} wireframe={wireframe} onFloor />
  }
  if (model.primitive) return <Primitive type={model.primitive} color={color} wireframe={wireframe} />
  if (model.file) return <GLBModel url={model.file} wireframe={wireframe} neutral={neutral} onFloor />
  return null
}