// ─────────────────────────────────────────────────────────────
// ДЗЕРКАЛО / ПЕРЕВЕРТАННЯ зображення
//   horizontal — відобразити зліва направо (дзеркало)
//   vertical   — відобразити зверху вниз (догори дном)
// Піксель, що стоїть у позиції (x, y) нового зображення, береться
// з "дзеркальної" позиції старого: x → ширина−1−x, y → висота−1−y.
// ─────────────────────────────────────────────────────────────

export function flipImage(imageData, horizontal, vertical) {
  if (!horizontal && !vertical) return imageData

  const { width, height, data } = imageData
  const out = new ImageData(width, height)
  const target = out.data

  for (let y = 0; y < height; y++) {
    const sourceY = vertical ? height - 1 - y : y
    for (let x = 0; x < width; x++) {
      const sourceX = horizontal ? width - 1 - x : x
      const from = (sourceY * width + sourceX) * 4
      const to = (y * width + x) * 4
      target[to] = data[from]
      target[to + 1] = data[from + 1]
      target[to + 2] = data[from + 2]
      target[to + 3] = data[from + 3]
    }
  }
  return out
}