// ─────────────────────────────────────────────────────────────
// СІТКА для перенесення малюнка (малюється на canvas)
//   g = { enabled, cols, diagonals, labels, color, opacity }
// Клітинки квадратні; остання смуга знизу може бути неповною.
// Стовпці позначаються літерами (A, B, C…), рядки — цифрами (1, 2, 3…).
// ─────────────────────────────────────────────────────────────

export function drawGrid(ctx, width, height, g) {
  if (!g.enabled) return

  const cell = width / g.cols
  const rows = Math.ceil(height / cell - 1e-6)
  const fullRows = Math.floor(height / cell + 1e-6)
  const lineWidth = Math.max(1, Math.max(width, height) * 0.0016)

  ctx.save()
  ctx.globalAlpha = g.opacity
  ctx.strokeStyle = g.color
  ctx.fillStyle = g.color
  ctx.lineWidth = lineWidth

  // Внутрішні лінії та рамка
  ctx.beginPath()
  for (let i = 1; i < g.cols; i++) {
    ctx.moveTo(i * cell, 0)
    ctx.lineTo(i * cell, height)
  }
  for (let j = 1; j < rows; j++) {
    ctx.moveTo(0, j * cell)
    ctx.lineTo(width, j * cell)
  }
  ctx.rect(lineWidth / 2, lineWidth / 2, width - lineWidth, height - lineWidth)
  ctx.stroke()

  // Діагоналі у кожній повній клітинці
  if (g.diagonals) {
    ctx.beginPath()
    for (let col = 0; col < g.cols; col++) {
      for (let row = 0; row < fullRows; row++) {
        const x = col * cell
        const y = row * cell
        ctx.moveTo(x, y)
        ctx.lineTo(x + cell, y + cell)
        ctx.moveTo(x + cell, y)
        ctx.lineTo(x, y + cell)
      }
    }
    ctx.lineWidth = lineWidth * 0.6
    ctx.stroke()
  }

  // Позначення клітинок
  if (g.labels) {
    const fontSize = Math.max(10, cell * 0.16)
    ctx.font = `${fontSize}px "Courier Prime", monospace`
    ctx.textBaseline = 'top'
    for (let col = 0; col < g.cols; col++) {
      for (let row = 0; row < rows; row++) {
        ctx.fillText(`${String.fromCharCode(65 + col)}${row + 1}`, col * cell + cell * 0.07, row * cell + cell * 0.05)
      }
    }
  }

  ctx.restore()
}