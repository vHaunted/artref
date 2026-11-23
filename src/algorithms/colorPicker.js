// ─────────────────────────────────────────────────────────────
// ПІПЕТКА: колір одного пікселя
// Повертає колір (RGB, HEX) та "value" — тональність за шкалою від 0 (чорне)
// до 10 (біле). Тональність береться зі світлості L* у просторі Lab:
// саме вона найближча до того, як художник оцінює "світле / темне".
// ─────────────────────────────────────────────────────────────
import { rgbToLab } from './colorSpaces.js'
import { rgbToHex } from './palette.js'

export function samplePixel(imageData, x, y) {
  const { width, height, data } = imageData
  const px = Math.min(width - 1, Math.max(0, Math.floor(x)))
  const py = Math.min(height - 1, Math.max(0, Math.floor(y)))
  const i = (py * width + px) * 4
  const r = data[i]
  const g = data[i + 1]
  const b = data[i + 2]

  const lab = new Float64Array(3)
  rgbToLab(r, g, b, lab, 0)

  return { x: px, y: py, rgb: [r, g, b], hex: rgbToHex(r, g, b), value: lab[0] / 10 }
}