// ─────────────────────────────────────────────────────────────
// ЯКІСТЬ ПАЛІТРИ та ПОРІВНЯННЯ колірних просторів
//
// Ідея оцінки: уявімо, що кожен піксель зображення перефарбовано в
// найближчий колір палітри. Чим менша середня різниця (ΔE) між
// оригінальним пікселем і цим кольором, тим краще палітра представляє зображення.
// Оцінка не залежить від того, в якому просторі палітру шукали.
// ─────────────────────────────────────────────────────────────
import { rgbToLab } from './colorSpaces.js'
import { deltaE2000, deltaE76 } from './colorDifference.js'
import { extractPalette } from './palette.js'

const EVAL_SAMPLES = 20000
const ALPHA_LIMIT = 128

// Повертає середні ΔE76 та ΔE2000 (чим менше, тим краще)
export function evaluatePalette(imageData, colors) {
  if (colors.length === 0) return { deltaE76: 0, deltaE2000: 0 }

  const { data } = imageData
  const pixelCount = data.length / 4

  // Палітру переводимо в Lab один раз
  const paletteLab = new Float64Array(colors.length * 3)
  colors.forEach((c, i) => rgbToLab(c.rgb[0], c.rgb[1], c.rgb[2], paletteLab, i * 3))

  const stride = Math.max(1, Math.floor(pixelCount / EVAL_SAMPLES))
  const lab = new Float64Array(3)
  let sum76 = 0
  let sum2000 = 0
  let n = 0

  for (let p = 0; p < pixelCount; p += stride) {
    const i = p * 4
    if (data[i + 3] < ALPHA_LIMIT) continue
    rgbToLab(data[i], data[i + 1], data[i + 2], lab, 0)

    // Найближчий колір палітри (окремо за кожною з двох метрик)
    let best76 = Infinity
    let best2000 = Infinity
    for (let c = 0; c < colors.length; c++) {
      const L = paletteLab[3 * c]
      const a = paletteLab[3 * c + 1]
      const b = paletteLab[3 * c + 2]
      const d76 = deltaE76(lab[0], lab[1], lab[2], L, a, b)
      if (d76 < best76) best76 = d76
      const d2000 = deltaE2000(lab[0], lab[1], lab[2], L, a, b)
      if (d2000 < best2000) best2000 = d2000
    }
    sum76 += best76
    sum2000 += best2000
    n++
  }

  return { deltaE76: sum76 / n, deltaE2000: sum2000 / n }
}

// Будує палітру в обох просторах і міряє якість та час
export function comparePalettes(imageData, k, options = {}) {
  return ['rgb', 'lab'].map((space) => {
    const start = performance.now()
    const result = extractPalette(imageData, k, { space, ...options })
    const timeMs = performance.now() - start
    return { space, ...result, timeMs, error: evaluatePalette(imageData, result.colors) }
  })
}