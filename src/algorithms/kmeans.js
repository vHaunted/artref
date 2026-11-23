// ─────────────────────────────────────────────────────────────
// K-MEANS (метод Ллойда) з ініціалізацією K-means++
//
// Працює з точками у 3-вимірному просторі: (R,G,B) або (L,a,b).
// Точки лежать у плоскому масиві: [x0,y0,z0, x1,y1,z1, ...]
// ─────────────────────────────────────────────────────────────

// Генератор псевдовипадкових чисел із "зерном" (seed):
// те саме зерно дає ту саму послідовність, тому результат повторюваний
export function mulberry32(seed) {
  let a = seed >>> 0
  return function () {
    let t = (a += 0x6d2b79f5)
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Квадрат відстані між точкою i та центром c (корінь не беремо: він
// не змінює, який центр найближчий, а рахується повільніше)
function squaredDistance(points, i, centers, c) {
  const dx = points[3 * i] - centers[3 * c]
  const dy = points[3 * i + 1] - centers[3 * c + 1]
  const dz = points[3 * i + 2] - centers[3 * c + 2]
  return dx * dx + dy * dy + dz * dz
}

function setCenter(centers, c, points, i) {
  centers[3 * c] = points[3 * i]
  centers[3 * c + 1] = points[3 * i + 1]
  centers[3 * c + 2] = points[3 * i + 2]
}

// K-means++: розумний вибір початкових центрів
// Перший центр - випадкова точка. Кожен наступний - випадкова точка, але
// чим далі вона від уже вибраних центрів, тим більша її ймовірність
// (пропорційно квадрату відстані). Так початкові центри розкидані
function initCenters(points, n, k, rng) {
  const centers = new Float32Array(k * 3)
  const nearest = new Float64Array(n).fill(Infinity) // відстань квадратна до найближчого вибраного центру

  setCenter(centers, 0, points, Math.floor(rng() * n))

  for (let c = 1; c < k; c++) {
    let total = 0
    for (let i = 0; i < n; i++) {
      const d = squaredDistance(points, i, centers, c - 1)
      if (d < nearest[i]) nearest[i] = d
      total += nearest[i]
    }

    let chosen = Math.floor(rng() * n) // запасний варіант: усі точки однакові
    if (total > 0) {
      let target = rng() * total
      chosen = n - 1
      for (let i = 0; i < n; i++) {
        target -= nearest[i]
        if (target <= 0) {
          chosen = i
          break
        }
      }
    }
    setCenter(centers, c, points, chosen)
  }
  return centers
}

// Основна функція
// points - Float32Array [x,y,z, x,y,z, ...]
// k - кількість кластерів
// Повертає { centers, labels, iterations, converged }
export function kmeans(points, k, { maxIterations = 50, seed = 1 } = {}) {
  const n = points.length / 3
  const rng = mulberry32(seed)

  const centers = initCenters(points, n, k, rng)
  const labels = new Uint8Array(n).fill(255) // 255 = "ще не призначено"
  const distances = new Float64Array(n) // відстань квадратна точки до її центру

  let iterations = 0
  let converged = false

  while (iterations < maxIterations) {
    iterations++

    // КРОК А: кожна точка -> найближчий центр
    let changed = 0
    for (let i = 0; i < n; i++) {
      let best = 0
      let bestDistance = Infinity
      for (let c = 0; c < k; c++) {
        const d = squaredDistance(points, i, centers, c)
        if (d < bestDistance) {
          bestDistance = d
          best = c
        }
      }
      distances[i] = bestDistance
      if (labels[i] !== best) {
        labels[i] = best
        changed++
      }
    }

    // Якщо жодна точка не змінила кластер - алгоритм збігся
    if (changed === 0) {
      converged = true
      break
    }

    // КРОК Б: новий центр = середнє арифметичне точок кластера
    const sums = new Float64Array(k * 3)
    const counts = new Uint32Array(k)
    for (let i = 0; i < n; i++) {
      const c = labels[i]
      sums[3 * c] += points[3 * i]
      sums[3 * c + 1] += points[3 * i + 1]
      sums[3 * c + 2] += points[3 * i + 2]
      counts[c]++
    }

    for (let c = 0; c < k; c++) {
      if (counts[c] > 0) {
        centers[3 * c] = sums[3 * c] / counts[c]
        centers[3 * c + 1] = sums[3 * c + 1] / counts[c]
        centers[3 * c + 2] = sums[3 * c + 2] / counts[c]
      } else {
        // Порожній кластер: ставимо центр у точку, найвіддаленішу від свого центру
        let far = 0
        for (let i = 1; i < n; i++) if (distances[i] > distances[far]) far = i
        setCenter(centers, c, points, far)
        distances[far] = 0
      }
    }
  }

  return { centers, labels, iterations, converged }
}