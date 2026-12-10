import { useCallback, useEffect, useRef, useState } from 'react'
import { ditherImage } from '../lib/dither'

const cache = new Map() // «src|pixel» -> дізерна картинка

// Звичайне зображення з дізерінгом. Використовується замість <img>:
//   <DitherImage src="/images/x.png" alt="..." /> зникає при наведенні
//   <DitherImage src="/images/x.png" alt="..." reveal={false} />дізерінг лишається завжди
//   <DitherImage src="/images/x.png" alt="..." pixel={4} /> крупніше зерно
export default function DitherImage({ src, alt = '', className = '', pixel, reveal = true }) {
  const ref = useRef(null)
  const [layer, setLayer] = useState(null) // { url, style }

  const compute = useCallback(() => {
    const img = ref.current
    if (!img || !img.naturalWidth) return
    const key = `${src}|${pixel ?? ''}`
    const url = cache.get(key) ?? ditherImage(img, { pixel })
    if (!url) return
    cache.set(key, url)
    // шар повторює обрізання та заокруглення оригіналу
    const cs = getComputedStyle(img)
    setLayer({ url, style: { objectFit: cs.objectFit, objectPosition: cs.objectPosition, borderRadius: cs.borderRadius } })
  }, [src, pixel])

  // картинка могла завантажитись ще до того, як зʼявився обробник onLoad
  useEffect(() => {
    if (ref.current?.complete) compute()
  }, [compute])

  return (
    <span className={['dither-wrap', reveal ? 'reveal' : '', className].filter(Boolean).join(' ')}>
      <img ref={ref} src={src} alt={alt} loading="lazy" onLoad={compute} onError={(e) => (e.currentTarget.style.display = 'none')} />
      {layer && <img className="dither-layer" src={layer.url} style={layer.style} alt="" aria-hidden="true" draggable={false} />}
    </span>
  )
}