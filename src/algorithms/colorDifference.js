// ─────────────────────────────────────────────────────────────
// РІЗНИЦЯ МІЖ КОЛЬОРАМИ (ΔE) у просторі Lab
//   ΔE76   — проста евклідова відстань у Lab
//   ΔE2000 — складніша формула CIEDE2000, точніше відповідає тому,
//            як людське око бачить різницю кольорів
// Орієнтир: ΔE ≈ 1 — майже непомітно; 2–10 — помітно при уважному погляді;
//           понад 10 — це вже явно різні кольори.
// ─────────────────────────────────────────────────────────────

export function deltaE76(L1, a1, b1, L2, a2, b2) {
  const dL = L1 - L2
  const da = a1 - a2
  const db = b1 - b2
  return Math.sqrt(dL * dL + da * da + db * db)
}

const RAD = Math.PI / 180
const POW25_7 = Math.pow(25, 7)

// кут відтінку в градусах [0, 360)
function hueAngle(b, aPrime) {
  if (b === 0 && aPrime === 0) return 0
  const h = Math.atan2(b, aPrime) / RAD
  return h < 0 ? h + 360 : h
}

export function deltaE2000(L1, a1, b1, L2, a2, b2) {
  // 1. Насиченість (chroma) і поправка на сині відтінки
  const C1 = Math.hypot(a1, b1)
  const C2 = Math.hypot(a2, b2)
  const Cmean7 = Math.pow((C1 + C2) / 2, 7)
  const G = 0.5 * (1 - Math.sqrt(Cmean7 / (Cmean7 + POW25_7)))
  const a1p = (1 + G) * a1
  const a2p = (1 + G) * a2
  const C1p = Math.hypot(a1p, b1)
  const C2p = Math.hypot(a2p, b2)
  const h1p = hueAngle(b1, a1p)
  const h2p = hueAngle(b2, a2p)

  // 2. Різниці по світлості, насиченості та відтінку
  const dLp = L2 - L1
  const dCp = C2p - C1p
  const chromaProduct = C1p * C2p
  let dhp = 0
  if (chromaProduct !== 0) {
    dhp = h2p - h1p
    if (dhp > 180) dhp -= 360
    else if (dhp < -180) dhp += 360
  }
  const dHp = 2 * Math.sqrt(chromaProduct) * Math.sin((dhp / 2) * RAD)

  // 3. Середні значення
  const Lmean = (L1 + L2) / 2
  const Cmean = (C1p + C2p) / 2
  let hmean = h1p + h2p
  if (chromaProduct !== 0) {
    if (Math.abs(h1p - h2p) <= 180) hmean = (h1p + h2p) / 2
    else hmean = h1p + h2p < 360 ? (h1p + h2p + 360) / 2 : (h1p + h2p - 360) / 2
  }

  // 4. Вагові функції
  const T =
    1 -
    0.17 * Math.cos((hmean - 30) * RAD) +
    0.24 * Math.cos(2 * hmean * RAD) +
    0.32 * Math.cos((3 * hmean + 6) * RAD) -
    0.2 * Math.cos((4 * hmean - 63) * RAD)
  const dTheta = 30 * Math.exp(-Math.pow((hmean - 275) / 25, 2))
  const Cmean7p = Math.pow(Cmean, 7)
  const Rc = 2 * Math.sqrt(Cmean7p / (Cmean7p + POW25_7))
  const Sl = 1 + (0.015 * Math.pow(Lmean - 50, 2)) / Math.sqrt(20 + Math.pow(Lmean - 50, 2))
  const Sc = 1 + 0.045 * Cmean
  const Sh = 1 + 0.015 * Cmean * T
  const Rt = -Math.sin(2 * dTheta * RAD) * Rc

  // 5. Підсумок
  const l = dLp / Sl
  const c = dCp / Sc
  const h = dHp / Sh
  return Math.sqrt(l * l + c * c + h * h + Rt * c * h)
}