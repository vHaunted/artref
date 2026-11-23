// ─────────────────────────────────────────────────────────────
// РОЗМИТТЯ ("Squint") — гаусове розмиття власної реалізації
//
// Ідея: розмиття за Гаусом можна дуже добре наблизити, якщо тричі
// застосувати просте розмиття "ковзне середнє" (box blur). Це випливає
// з центральної граничної теореми. Перевага: час роботи НЕ залежить від
// сили розмиття (рахуємо ковзну суму, а не перемножуємо сотні чисел).
//
// Кожне розмиття робимо у два проходи: по рядках, потім по стовпцях.
// Краї зображення: крайні пікселі "продовжуються" (щоб краї не темніли).
// ─────────────────────────────────────────────────────────────

// Підбирає розміри трьох "вікон" так, щоб сумарне розмиття відповідало заданій σ.
// (Метод Ківа Кутскіра: дисперсія вікна розміру s дорівнює (s^(2)−1)/12.)
function boxSizesForGauss(sigma, passes) {
  const idealWidth = Math.sqrt((12 * sigma * sigma) / passes + 1)
  let lower = Math.floor(idealWidth)
  if (lower % 2 === 0) lower-- // розмір вікна має бути непарним
  const upper = lower + 2

  const idealLowerCount =
    (12 * sigma * sigma - passes * lower * lower - 4 * passes * lower - 3 * passes) / (-4 * lower - 4)
  const lowerCount = Math.round(idealLowerCount)

  return Array.from({ length: passes }, (_, i) => (i < lowerCount ? lower : upper))
}

// Розмиття однієї лінії (рядка або стовпця) ковзним середнім.
//   count  - довжина лінії,  stride - крок між сусідніми елементами,
//   offset - індекс першого елемента,  radius - півширина вікна
function boxBlurLine(src, dst, count, stride, offset, radius) {
  const last = count - 1
  const scale = 1 / (2 * radius + 1)

  // Сума вікна для першого елемента
  let sum = 0
  for (let j = -radius; j <= radius; j++) {
    const index = j < 0 ? 0 : j > last ? last : j
    sum += src[offset + index * stride]
  }

  for (let i = 0; i < count; i++) {
    dst[offset + i * stride] = sum * scale
    // Зсуваємо вікно: додаємо елемент, що входить, віднімаємо той, що виходить
    const adding = i + radius + 1 > last ? last : i + radius + 1
    const removing = i - radius < 0 ? 0 : i - radius
    sum += src[offset + adding * stride] - src[offset + removing * stride]
  }
}

// Розмиття ВСІХ стовпців за один прохід: рухаємось рядок за рядком
// (так процесор читає пам'ять підряд, і це значно швидше, ніж стовпець за стовпцем).
// Для кожного стовпця тримаємо свою ковзну суму в масиві sums.
function boxBlurColumns(src, dst, width, height, radius) {
  const last = height - 1
  const scale = 1 / (2 * radius + 1)
  const sums = new Float64Array(width)

  // Суми вікон для першого рядка
  for (let j = -radius; j <= radius; j++) {
    const row = (j < 0 ? 0 : j > last ? last : j) * width
    for (let x = 0; x < width; x++) sums[x] += src[row + x]
  }

  for (let y = 0; y < height; y++) {
    const out = y * width
    const adding = (y + radius + 1 > last ? last : y + radius + 1) * width
    const removing = (y - radius < 0 ? 0 : y - radius) * width
    for (let x = 0; x < width; x++) {
      dst[out + x] = sums[x] * scale
      sums[x] += src[adding + x] - src[removing + x]
    }
  }
}

// imageData - ImageData; sigma - сила розмиття (у пікселях)
// Повертає новий ImageData (якщо розмиття майже нульове - те саме зображення).
export function gaussianBlur(imageData, sigma) {
  if (sigma < 0.5) return imageData

  const { width, height, data } = imageData
  const total = width * height
  const out = new ImageData(width, height)
  const sizes = boxSizesForGauss(sigma, 3)

  const a = new Float32Array(total)
  const b = new Float32Array(total)

  for (let channel = 0; channel < 3; channel++) {
    for (let i = 0; i < total; i++) a[i] = data[i * 4 + channel]

    for (const size of sizes) {
      const radius = (size - 1) / 2
      for (let y = 0; y < height; y++) boxBlurLine(a, b, width, 1, y * width, radius) // по рядках
      boxBlurColumns(b, a, width, height, radius)                                    // по стовпцях
    }

    for (let i = 0; i < total; i++) out.data[i * 4 + channel] = a[i]
  }

  for (let i = 0; i < total; i++) out.data[i * 4 + 3] = data[i * 4 + 3] // прозорість без змін
  return out
}

// (для перевірок) експортуємо розміри вікон
export { boxSizesForGauss }