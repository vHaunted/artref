import { useEffect, useRef } from 'react'
import { ditherImage } from '../lib/dither'

// Дізерінг для фонового зображення блоку (CSS background-image), наприклад hero.
// Класти першим елементом усередину блоку, фон якого треба «задізерити»:
//   <header className="home-hero">
//     <DitherBackground />
//     ...вміст...
//   </header>
// Компонент сам знаходить картинку у CSS блоку і підміняє саме її, а градієнт, розмір, позиція і колір

export default function DitherBackground({ pixel, reveal = false }) {
  const anchor = useRef(null)

  useEffect(() => {
    const host = anchor.current?.parentElement
    if (!host) return
    let alive = true
    let dithered = null
    const inlineBefore = host.style.backgroundImage
    const renderingBefore = host.style.imageRendering

    const full = getComputedStyle(host).backgroundImage
    const found = full.match(/url\((['"]?)(.*?)\1\)/)
    if (!found) return

    const show = () => {
      if (dithered) host.style.backgroundImage = dithered
    }
    const hide = () => {
      host.style.backgroundImage = inlineBefore
    }

    const img = new Image()
    img.onload = () => {
      if (!alive) return
      const url = ditherImage(img, { pixel, width: host.clientWidth })
      if (!url) return
      dithered = full.replace(found[0], () => `url("${url}")`)
      host.style.imageRendering = 'pixelated'
      if (reveal) {
        host.addEventListener('mouseenter', hide)
        host.addEventListener('mouseleave', show)
      }
      if (!(reveal && host.matches(':hover'))) show()
    }
    img.src = found[2]

    return () => {
      alive = false
      host.removeEventListener('mouseenter', hide)
      host.removeEventListener('mouseleave', show)
      host.style.backgroundImage = inlineBefore
      host.style.imageRendering = renderingBefore
    }
  }, [pixel, reveal])

  return <span ref={anchor} hidden />
}