// ─────────────────────────────────────────────────────────────
// ВИЛУЧЕННЯ ПАЛІТРИ ЗОБРАЖЕННЯ (K-means) + розподіл кольорів
// ─────────────────────────────────────────────────────────────
import { kmeans } from './kmeans.js'
import { labToRgb, rgbToLab } from './colorSpaces.js'

const MAX_SAMPLES = 20000 // скільки пікселів беремо для кластеризації
const ALPHA_LIMIT = 128   // напівпрозорі пікселі ігноруємо

// Колірні простори, у яких можна кластеризувати.
//   toPoint   — перетворює піксель на координати точки
//   fromPoint — перетворює координати центру назад у RGB
const COLOR_SPACES = {
  rgb: {
    toPoint: (r, g, b, out, offset) => {
      out[offset] = r
      out[offset + 1] = g
      out[offset + 2] = b
    },
    fromPoint: (x, y, z) => [x, y, z],
  },
  lab: {
    toPoint: rgbToLab,
    fromPoint: labToRgb,
  },
}

const clampByte = (v) => Math.max(0, Math.min(255, Math.round(v)))

export function rgbToHex(r, g, b) {
  return '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')
}

// imageData — звичайний ImageData із canvas; k — кількість кольорів палітри.
// Повертає { colors: [{ rgb, hex, share }], sampleSize, iterations, converged }
export function extractPalette(imageData, k = 5, { space = 'rgb', seed = 1, maxIterations = 50 } = {}) {
  const { data } = imageData
  const colorSpace = COLOR_SPACES[space]
  const pixelCount = data.length / 4

  // КРОК 1. Вибірка: беремо кожен stride-й піксель (щоб було ≈ 20 000 точок)
  const stride = Math.max(1, Math.floor(pixelCount / MAX_SAMPLES))
  const sample = new Float32Array(Math.ceil(pixelCount / stride) * 3)
  let n = 0
  for (let p = 0; p < pixelCount; p += stride) {
    const i = p * 4
    if (data[i + 3] < ALPHA_LIMIT) continue
    colorSpace.toPoint(data[i], data[i + 1], data[i + 2], sample, n * 3)
    n++
  }
  if (n === 0) return { colors: [], sampleSize: 0, iterations: 0, converged: true }

  const points = sample.subarray(0, n * 3)
  const clusters = Math.min(k, n)

  // КРОК 2. Кластеризація вибірки
  const { centers, iterations, converged } = kmeans(points, clusters, { seed, maxIterations })

  // КРОК 3. Прохід по ВСІХ пікселях: до якого центру належить кожен? Звідси частки.
  const counts = new Uint32Array(clusters)
  const point = new Float32Array(3)
  let counted = 0
  for (let p = 0; p < pixelCount; p++) {
    const i = p * 4
    if (data[i + 3] < ALPHA_LIMIT) continue
    colorSpace.toPoint(data[i], data[i + 1], data[i + 2], point, 0)

    let best = 0
    let bestDistance = Infinity
    for (let c = 0; c < clusters; c++) {
      const dx = point[0] - centers[3 * c]
      const dy = point[1] - centers[3 * c + 1]
      const dz = point[2] - centers[3 * c + 2]
      const d = dx * dx + dy * dy + dz * dz
      if (d < bestDistance) {
        bestDistance = d
        best = c
      }
    }
    counts[best]++
    counted++
  }

  // КРОК 4. Формуємо палітру: центр → колір, лічильник → частка; сортуємо за часткою
  const colors = []
  for (let c = 0; c < clusters; c++) {
    if (counts[c] === 0) continue
    const [r, g, b] = colorSpace.fromPoint(centers[3 * c], centers[3 * c + 1], centers[3 * c + 2]).map(clampByte)
    colors.push({ rgb: [r, g, b], hex: rgbToHex(r, g, b), share: counts[c] / counted })
  }
  colors.sort((a, b) => b.share - a.share)

  return { colors, sampleSize: n, iterations, converged }
}