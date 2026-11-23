// ─────────────────────────────────────────────────────────────
// КОЛІРНІ ПРОСТОРИ: sRGB ↔ лінійний RGB ↔ XYZ ↔ CIELAB
//
// Ланцюжок перетворення RGB -> Lab:
// 1. sRGB-декодування (прибираємо "гамму"): значення 0–255 -> лінійне світло 0–1
// 2. лінійний RGB -> XYZ (множення на матрицю, білий D65)
// 3. XYZ -> Lab (кубічний корінь, нормування на білий)
// Зворотне перетворення Lab -> RGB - ті самі кроки у зворотному порядку.
// ─────────────────────────────────────────────────────────────

// Білий колір D65 (стандартне денне освітлення) у просторі XYZ
const WHITE_X = 0.95047
const WHITE_Y = 1.0
const WHITE_Z = 1.08883

// Константи функції f() для Lab
const DELTA = 6 / 29
const DELTA_SQUARED = DELTA * DELTA
const DELTA_CUBED = DELTA * DELTA * DELTA

// КРОК 1. sRGB-декодування. Таблиця на 256 значень, щоб не рахувати степінь щоразу
const SRGB_TO_LINEAR = new Float64Array(256)
for (let v = 0; v < 256; v++) {
  const c = v / 255
  SRGB_TO_LINEAR[v] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
}

// Зворотне: лінійне світло 0–1 → значення sRGB 0–255 (дробове)
export function linearToSrgb(c) {
  const clamped = Math.min(1, Math.max(0, c))
  const encoded = clamped <= 0.0031308 ? 12.92 * clamped : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055
  return encoded * 255
}

// Функція f() з визначення Lab: кубічний корінь, а для дуже темних - пряма лінія
function labF(t) {
  return t > DELTA_CUBED ? Math.cbrt(t) : t / (3 * DELTA_SQUARED) + 4 / 29
}

// Обернена до f()
function labFInverse(t) {
  return t > DELTA ? t * t * t : 3 * DELTA_SQUARED * (t - 4 / 29)
}

// RGB (цілі 0–255) -> Lab. Результат записується в out[offset], out[offset+1], out[offset+2].
export function rgbToLab(r, g, b, out, offset = 0) {
  // 1. sRGB → лінійний RGB
  const lr = SRGB_TO_LINEAR[r]
  const lg = SRGB_TO_LINEAR[g]
  const lb = SRGB_TO_LINEAR[b]

  // 2. лінійний RGB -> XYZ
  const x = 0.4124564 * lr + 0.3575761 * lg + 0.1804375 * lb
  const y = 0.2126729 * lr + 0.7151522 * lg + 0.0721750 * lb
  const z = 0.0193339 * lr + 0.1191920 * lg + 0.9503041 * lb

  // 3. XYZ -> Lab
  const fx = labF(x / WHITE_X)
  const fy = labF(y / WHITE_Y)
  const fz = labF(z / WHITE_Z)

  out[offset] = 116 * fy - 16 // L - світлість 0..100
  out[offset + 1] = 500 * (fx - fy) // a - зелений <-> червоний
  out[offset + 2] = 200 * (fy - fz) // b - синій <-> жовтий
}

// Lab → RGB. Повертає [r, g, b] у діапазоні 0–255 (дробові; кольори поза межами sRGB обрізаються).
export function labToRgb(L, a, b) {
  // 3. (зворотно) Lab -> XYZ
  const fy = (L + 16) / 116
  const fx = fy + a / 500
  const fz = fy - b / 200
  const x = WHITE_X * labFInverse(fx)
  const y = WHITE_Y * labFInverse(fy)
  const z = WHITE_Z * labFInverse(fz)

  // 2. (зворотно) XYZ -> лінійний RGB
  const lr = 3.2404542 * x - 1.5371385 * y - 0.4985314 * z
  const lg = -0.969266 * x + 1.8760108 * y + 0.041556 * z
  const lb = 0.0556434 * x - 0.2040259 * y + 1.0572252 * z

  // 1. (зворотно) лінійний RGB → sRGB
  return [linearToSrgb(lr), linearToSrgb(lg), linearToSrgb(lb)]
}