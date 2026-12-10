// Упорядкований dithering(матриця Баєра 4×4) у палітрі сайту
export const DITHER = {
  palette: ['#22201C', '#53522D','#6D7B69', '#cac7a6', '#FAF8F1'], // від найтемнішого до найсвітлішого
  pixel: 1.9, // розмір «пікселя» - більше число = крупніше зерно
  contrast: 1.15, // легке підсилення контрасту перед дізерінгом (1 = без змін)
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]

const hexToRgb = (hex) => {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

// Перетворює масив пікселів RGBA (як в ImageData.data) на дізерний на місці
export function ditherPixels(px, w, h, palette = DITHER.palette, contrast = DITHER.contrast) {
  const pal = palette.map(hexToRgb)
  const top = pal.length - 1
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4
      if (px[i + 3] < 128) {
        px[i + 3] = 0 // прозорі пікселі лишаємо прозорими
        continue
      }
      // яскравість 0..1 (за sRGB-значеннями, як у Value Study)
      let lum = (0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]) / 255
      lum = Math.min(1, Math.max(0, (lum - 0.5) * contrast + 0.5))
      const v = lum * top
      const base = Math.min(top - 1, Math.floor(v))
      const threshold = (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16
      const c = pal[v - base > threshold ? base + 1 : base]
      px[i] = c[0]
      px[i + 1] = c[1]
      px[i + 2] = c[2]
      px[i + 3] = 255
    }
  }
}

// Повертає dataURL з дізерною версією зображення (або null, якщо браузер не дозволив прочитати пікселі)
export function ditherImage(img, { pixel = DITHER.pixel, width } = {}) {
  try {
    const w = Math.max(48, Math.round((width || img.clientWidth || 240) / pixel))
    const h = Math.max(1, Math.round((w * img.naturalHeight) / img.naturalWidth))
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    ctx.drawImage(img, 0, 0, w, h)
    const data = ctx.getImageData(0, 0, w, h)
    ditherPixels(data.data, w, h)
    ctx.putImageData(data, 0, 0)
    return canvas.toDataURL('image/png')
  } catch {
    return null
  }
}