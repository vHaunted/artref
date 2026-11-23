import * as THREE from 'three'

const TAU = Math.PI * 2

// Seeded random numbers: the same seed always gives the same composition
function mulberry32(a) {
  return function () {
    let t = (a += 0x6d2b79f5)
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const between = (rng, min, max) => min + (max - min) * rng()
const boxSize = (rng) => [between(rng, 1, 1.7), between(rng, 1, 1.7), between(rng, 1, 1.7)]
const spin = (rng) => [between(rng, 0, TAU), between(rng, 0, TAU), between(rng, 0, TAU)]
const offset = (rng, r) => [between(rng, -r, r), between(rng, -r, r), between(rng, -r, r)]

// A stack of 3-5 boxes. "tilt" makes the stack irregular.
function stack(rng, tilt) {
  const count = 3 + Math.floor(rng() * 3)
  const parts = []
  let y = 0
  for (let i = 0; i < count; i++) {
    const w = between(rng, 0.9, 1.9)
    const d = between(rng, 0.9, 1.9)
    const h = between(rng, 0.45, 0.95)
    parts.push({
      shape: 'box',
      size: [w, h, d],
      position: [between(rng, -0.25, 0.25), y + h / 2, between(rng, -0.25, 0.25)],
      rotation: [between(rng, -tilt, tilt), between(rng, 0, TAU), between(rng, -tilt, tilt)],
    })
    y += h
  }
  return parts
}

// Each recipe returns a list of parts: { shape, size, position, rotation }
const RECIPES = {
  'interlocking-boxes': (rng) => [
    { shape: 'box', size: boxSize(rng), position: [0, 0, 0], rotation: spin(rng) },
    { shape: 'box', size: boxSize(rng), position: offset(rng, 0.6), rotation: spin(rng) },
  ],

  'box-and-cylinder': (rng) => [
    { shape: 'box', size: boxSize(rng), position: [0, 0, 0], rotation: spin(rng) },
    { shape: 'cylinder', size: [between(rng, 0.4, 0.8), between(rng, 1.5, 2.4)], position: offset(rng, 0.4), rotation: spin(rng) },
  ],

  'stacked-boxes': (rng) => stack(rng, 0),
  'irregular-stack': (rng) => stack(rng, 0.25),

  'boxes-on-floor': (rng) => {
    const target = 4 + Math.floor(rng() * 3)
    const parts = []
    for (let tries = 0; tries < 300 && parts.length < target; tries++) {
      const w = between(rng, 0.5, 1.3)
      const d = between(rng, 0.5, 1.3)
      const h = between(rng, 0.4, 1.5)
      const x = between(rng, -2, 2)
      const z = between(rng, -2, 2)
      const r = Math.hypot(w, d) / 2
      const free = parts.every((p) => Math.hypot(p.position[0] - x, p.position[2] - z) > p.radius + r + 0.05)
      if (free) {
        parts.push({ shape: 'box', size: [w, h, d], position: [x, h / 2, z], rotation: [0, between(rng, 0, TAU), 0], radius: r })
      }
    }
    return parts
  },
}

function makeGeometry(part) {
  switch (part.shape) {
    case 'cylinder':
      return new THREE.CylinderGeometry(part.size[0], part.size[0], part.size[1], 48)
    case 'sphere':
      return new THREE.SphereGeometry(part.size[0], 48, 32)
    default:
      return new THREE.BoxGeometry(...part.size)
  }
}

export function buildComposition(id, seed, color) {
  const rng = mulberry32(seed)
  const parts = RECIPES[id](rng)
  const material = new THREE.MeshStandardMaterial({ color, roughness: 0.8 })
  const group = new THREE.Group()

  parts.forEach((part) => {
    const mesh = new THREE.Mesh(makeGeometry(part), material)
    mesh.position.set(...part.position)
    mesh.rotation.set(...part.rotation)
    mesh.castShadow = true
    mesh.receiveShadow = true
    group.add(mesh)
  })
  return group
}