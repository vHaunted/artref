// ─────────────────────────────────────────────────────────────
// ЗБЕРЕЖЕННЯ: зображення + смуга палітри збоку / зверху / знизу
//   position     — 'top' | 'bottom' | 'left' | 'right'
//   labels       — підписати кольори HEX-кодами
//   proportional — ширина кожного кольору пропорційна його частці на зображенні
// Повертає canvas.
// ─────────────────────────────────────────────────────────────

// Чорний чи білий текст краще читається на цьому кольорі
function textColorFor([r, g, b]) {
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 > 0.55 ? '#22201c' : '#faf8f1'
}

export function composeWithPalette(imageData, colors, { position = 'bottom', labels = true, proportional = false } = {}) {
  const { width, height } = imageData
  const horizontal = position === 'top' || position === 'bottom'
  const thickness = Math.max(60, Math.round(Math.min(width, height) * 0.14))

  const canvas = document.createElement('canvas')
  canvas.width = horizontal ? width : width + thickness
  canvas.height = horizontal ? height + thickness : height
  const ctx = canvas.getContext('2d')

  // Де лежить зображення, а де смуга
  const imageX = position === 'left' ? thickness : 0
  const imageY = position === 'top' ? thickness : 0
  const stripX = position === 'right' ? width : 0
  const stripY = position === 'bottom' ? height : 0
  ctx.putImageData(imageData, imageX, imageY)

  // Скільки місця займає смуга вздовж зображення
  const length = horizontal ? width : height
  const shareSum = colors.reduce((sum, c) => sum + c.share, 0) || 1

  let offset = 0
  colors.forEach((color) => {
    const size = proportional ? (color.share / shareSum) * length : length / colors.length
    const start = Math.round(offset)
    const end = Math.round(offset + size) // округлюємо кордони, щоб між клітинками не було щілин
    offset += size

    const cellWidth = horizontal ? end - start : thickness
    const cellHeight = horizontal ? thickness : end - start
    const x = horizontal ? stripX + start : stripX
    const y = horizontal ? stripY : stripY + start

    ctx.fillStyle = color.hex
    ctx.fillRect(x, y, cellWidth, cellHeight)

    if (labels) {
      const fontSize = Math.max(10, Math.min(cellWidth / 5.2, cellHeight * 0.4, 34))
      if (cellWidth >= fontSize * 5 && cellHeight >= fontSize * 1.6) {
        ctx.fillStyle = textColorFor(color.rgb)
        ctx.font = `${fontSize}px "Courier Prime", monospace`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(color.hex.toUpperCase(), x + cellWidth / 2, y + cellHeight / 2)
      }
    }
  })

  return canvas
}