import { useCallback, useEffect, useRef, useState } from 'react'
import { ditherImage } from '../lib/dither.js'

const cache = new Map() // src -> дізерна картинка, щоб не рахувати двічі

// Превʼю моделі: оригінал + зверху дізерна версія, яка зникає при наведенні (див. .thumb-dither у CSS)
export default function ThumbImage({ src, alt }) {
  const ref = useRef(null)
  const [dither, setDither] = useState(() => cache.get(src) ?? null)

  const compute = useCallback(() => {
    const img = ref.current
    if (!img || !img.naturalWidth) return
    const url = cache.get(src) ?? ditherImage(img)
    if (url) {
      cache.set(src, url)
      setDither(url)
    }
  }, [src])

  // картинка могла завантажитись ще до того, як зʼявився обробник onLoad
  useEffect(() => {
    if (ref.current?.complete) compute()
  }, [compute])

  return (
    <>
      <img
        ref={ref}
        src={src}
        alt={alt}
        loading="lazy"
        onLoad={compute}
        onError={(e) => (e.currentTarget.style.display = 'none')}
      />
      {dither && <img className="thumb-dither" src={dither} alt="" aria-hidden="true" draggable={false} />}
    </>
  )
}