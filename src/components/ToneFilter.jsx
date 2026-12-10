import { useEffect, useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'

// Фільтр тональностей для 3D-сцени: ті самі налаштування, що у Reference Analysis
// (чорно-біле, обмеження тонів, контраст, яскравість), але застосовані до картинки сцени.
//
// Як це працює:
//  1. сцена (модель, підлога, фон, тіні) малюється у проміжну текстуру;
//  2. один шейдер на весь екран перераховує кожен піксель так само, як buildLut() у ValueStudyPage;
//  3. ручки світла малюються поверх, вже без фільтра, щоб їх було видно.

// Ручки світла лежать на шарі 1: фільтр їх не чіпає
export const HANDLE_LAYER = 1

export const TONE_DEFAULTS = { gray: false, limit: false, tones: 5, contrast: 0, brightness: 0 }

export const isToneActive = (t) => t.gray || t.limit || t.contrast !== 0 || t.brightness !== 0

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`

const fragmentShader = /* glsl */ `
  uniform sampler2D tScene;
  uniform vec3 uBg;          // колір фону (sRGB, 0..1)
  uniform float uGray;
  uniform float uLimit;
  uniform float uTones;
  uniform float uContrastK;  // коефіцієнт контрасту (як f у buildLut)
  uniform float uBrightness;
  varying vec2 vUv;

  vec3 linearToSRGB(vec3 c) {
    c = clamp(c, 0.0, 1.0);
    vec3 lo = c * 12.92;
    vec3 hi = 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055;
    return mix(lo, hi, step(vec3(0.0031308), c));
  }

  void main() {
    vec4 t = texture2D(tScene, vUv);
    // у текстурі колір «помножений» на покриття (альфу): повертаємо справжній колір
    vec3 lin = t.a > 0.0001 ? t.rgb / t.a : vec3(0.0);
    #ifdef TONE_MAPPING
    lin = toneMapping(lin);
    #endif
    // де моделі немає, видно фон
    vec3 col = mix(uBg, linearToSRGB(lin), clamp(t.a, 0.0, 1.0));

    vec3 v = col * 255.0;
    if (uGray > 0.5) {
      float y = floor(dot(v, vec3(0.2126, 0.7152, 0.0722)) + 0.5);
      v = vec3(y);
    }
    v = clamp(uContrastK * (v + uBrightness - 128.0) + 128.0, 0.0, 255.0);
    if (uLimit > 0.5) {
      v = floor(v / 255.0 * (uTones - 1.0) + 0.5) * 255.0 / (uTones - 1.0);
    }
    gl_FragColor = vec4(v / 255.0, 1.0);
  }
`

const hexToRgb01 = (hex) => {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => v / 255)
}

export default function ToneFilter({ tone, bg }) {
  const gl = useThree((state) => state.gl)
  const scene = useThree((state) => state.scene)
  const camera = useThree((state) => state.camera)
  const size = useThree((state) => state.size)

  // Проміжна текстура з розмитими краями (MSAA) та запасом яскравості (HalfFloat),
  // бо світло може бути яскравішим за 1.0 до стискання тонів
  const target = useMemo(() => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }), [])

  const screen = useMemo(() => {
    const material = new THREE.ShaderMaterial({
      uniforms: {
        tScene: { value: null },
        uBg: { value: new THREE.Vector3() },
        uGray: { value: 0 },
        uLimit: { value: 0 },
        uTones: { value: 5 },
        uContrastK: { value: 1 },
        uBrightness: { value: 0 },
      },
      vertexShader,
      fragmentShader,
      depthTest: false,
      depthWrite: false,
    })
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material)
    mesh.frustumCulled = false
    const quadScene = new THREE.Scene()
    quadScene.add(mesh)
    const quadCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
    return { material, mesh, scene: quadScene, camera: quadCamera }
  }, [])

  const clearColor = useMemo(() => new THREE.Color(), [])

  useEffect(() => {
    const dpr = gl.getPixelRatio()
    target.setSize(Math.max(1, Math.floor(size.width * dpr)), Math.max(1, Math.floor(size.height * dpr)))
  }, [gl, target, size.width, size.height])

  useEffect(
    () => () => {
      target.dispose()
      screen.mesh.geometry.dispose()
      screen.material.dispose()
    },
    [target, screen]
  )

  // Пріоритет 1 = ми самі малюємо кадр замість стандартного рендеру
  useFrame(() => {
    const u = screen.material.uniforms
    const [r, g, b] = hexToRgb01(bg)
    u.tScene.value = target.texture
    u.uBg.value.set(r, g, b)
    u.uGray.value = tone.gray ? 1 : 0
    u.uLimit.value = tone.limit ? 1 : 0
    u.uTones.value = tone.tones
    u.uContrastK.value = (259 * (tone.contrast + 255)) / (255 * (259 - tone.contrast))
    u.uBrightness.value = tone.brightness

    const prevTarget = gl.getRenderTarget()
    const prevAutoClear = gl.autoClear
    const prevShadowAuto = gl.shadowMap.autoUpdate
    const prevBackground = scene.background
    const prevAlpha = gl.getClearAlpha()
    gl.getClearColor(clearColor)
    const prevLayers = camera.layers.mask

    // 1) сцена без ручок і без фону, на прозорому тлі
    scene.background = null
    camera.layers.set(0)
    gl.setClearColor(0x000000, 0)
    gl.setRenderTarget(target)
    gl.render(scene, camera)

    // 2) фільтр тональностей на весь екран
    gl.setRenderTarget(null)
    gl.render(screen.scene, screen.camera)

    // 3) ручки світла поверх (тіні вдруге не рахуємо)
    camera.layers.set(HANDLE_LAYER)
    gl.autoClear = false
    gl.shadowMap.autoUpdate = false
    gl.clearDepth()
    gl.render(scene, camera)

    // повертаємо все як було
    gl.shadowMap.autoUpdate = prevShadowAuto
    gl.autoClear = prevAutoClear
    gl.setRenderTarget(prevTarget)
    gl.setClearColor(clearColor, prevAlpha)
    scene.background = prevBackground
    camera.layers.mask = prevLayers
  }, 1)

  return null
}
