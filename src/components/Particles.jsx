/*
  Original project: ASTRAL by Felipe Henrique — Felipe H Design.
  Source: https://felipehdesign.com/labs/astral/
  Portfolio: https://felipehdesign.com/
*/

import { useEffect, useRef } from 'react'
import { Renderer, Camera, Geometry, Program, Mesh, Texture } from 'ogl'
import { createStation } from './space/station'
import { createSpaceZones } from './space/spaceZones'
import { makePlanets } from './space/Planets'
import {
  CELL_SIZE,
  computeCameraBasis,
  sampleCameraPath,
  sampleCameraPose,
  STAR_DEPTH,
  WORLD_SPACING,
} from '../utils/spaceCamera'
import { backdropFragment, meteorFragment } from './space/skyShaders'
import './Particles.css'

// Deterministic integer hash -> [0, 1)
function seeded(seed) {
  let t = (seed + 0x6d2b79f5) | 0
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

const STAR_VERTEX = /* glsl */ `
  attribute vec3 position;
  attribute vec3 color;
  attribute float size;
  attribute float twinklePhase;
  attribute float energy;

  uniform mat4 modelViewMatrix;
  uniform mat4 projectionMatrix;
  uniform float uDpr;
  uniform float uTime;
  uniform float uStarDepth;

  varying vec3 vColor;
  varying float vTwinkle;
  varying float vEnergy;
  varying float vDepthFade;

  void main() {
    vColor = color;
    vEnergy = energy;
    vTwinkle = 0.58 + 0.42 * sin(uTime * (1.1 + fract(twinklePhase) * 2.3) + twinklePhase * 6.2831);

    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    float dist = max(-mvPos.z, 8.0);

    // Smoothly fade near and far cell boundaries so stars never pop
    float nearFade = smoothstep(22.0, 145.0, dist);
    float farFade = 1.0 - smoothstep(uStarDepth - 580.0, uStarDepth, dist);
    vDepthFade = nearFade * farFade;

    float px = (1.15 + size * 0.088) * (1.0 + energy * 1.65) * uDpr * sqrt(1500.0 / dist);
    px *= 1.0 + 1.45 * smoothstep(34.,39.,size) * smoothstep(.88,1.,vTwinkle);
    gl_PointSize = clamp(px, 1.25 * uDpr, 13.0 * uDpr);
    gl_Position = projectionMatrix * mvPos;
  }
`

const STAR_FRAGMENT = /* glsl */ `
  precision highp float;

  varying vec3 vColor;
  varying float vTwinkle;
  varying float vEnergy;
  varying float vDepthFade;

  void main() {
    if (vDepthFade <= 0.005) discard;
    vec2 uv = gl_PointCoord.xy - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;

    float core = 1.0 - smoothstep(0.02, 0.36, d);
    // Rare subtle 4-point diffraction glint
    float glintGate = smoothstep(0.84, 1.0, vTwinkle + vEnergy * 0.6);
    float horiz = exp(-abs(uv.y) * 30.0) * exp(-abs(uv.x) * 6.5);
    float vert = exp(-abs(uv.x) * 30.0) * exp(-abs(uv.y) * 6.5);
    float flare = (horiz + vert) * glintGate * 0.65;

    float alpha = clamp((core + flare) * (0.44 + 0.56 * vTwinkle + vEnergy * 0.3) * vDepthFade, 0.0, 1.0);
    vec3 col = mix(vColor, vec3(0.97, 0.98, 1.0), clamp(core * 0.38 + vEnergy * 0.55 + flare * 0.5, 0.0, 1.0));
    gl_FragColor = vec4(col, alpha);
  }
`

const NEBULA_VERTEX = /* glsl */ `
  attribute vec3 position;
  attribute vec2 uv;

  uniform mat4 modelViewMatrix;
  uniform mat4 projectionMatrix;

  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const BACKDROP_VERTEX = /* glsl */ `
  attribute vec3 position;
  attribute vec2 uv;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`

// Pre-baked nebula cloud fragment: single texture sample per pixel instead of
// 15+ procedural fBM noise evaluations every frame.
const NEBULA_FRAGMENT = /* glsl */ `
  precision highp float;
  uniform sampler2D uMap;
  varying vec2 vUv;

  void main() {
    gl_FragColor = texture2D(uMap, vUv);
  }
`

function bakeNebulaTexture(gl, spec, size = 192) {
  const off = document.createElement('canvas')
  off.width = size
  off.height = size
  const ctx = off.getContext('2d')
  const img = ctx.createImageData(size, size)
  const data = img.data

  const hash = (x, y) => {
    const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123
    return s - Math.floor(s)
  }
  const noise = (x, y) => {
    const ix = Math.floor(x)
    const iy = Math.floor(y)
    const fx = x - ix
    const fy = y - iy
    const ux = fx * fx * (3 - 2 * fx)
    const uy = fy * fy * (3 - 2 * fy)
    const a = hash(ix, iy)
    const b = hash(ix + 1, iy)
    const c = hash(ix, iy + 1)
    const d = hash(ix + 1, iy + 1)
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy
  }
  const fbm = (x, y, octaves = 4) => {
    let v = 0
    let amp = 0.5
    let px = x
    let py = y
    for (let i = 0; i < octaves; i++) {
      v += amp * noise(px, py)
      px = px * 2.03 + 1.7
      py = py * 2.03 + 9.2
      amp *= 0.5
    }
    return v
  }
  const smoothstep = (e0, e1, x) => {
    const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)))
    return t * t * (3 - 2 * t)
  }

  for (let py = 0; py < size; py++) {
    const v = 1 - (py + 0.5) / size
    const cy = v - 0.5
    for (let px = 0; px < size; px++) {
      const u = (px + 0.5) / size
      const cx = u - 0.5
      const dist = Math.hypot(cx, cy)
      const radial = 1 - smoothstep(0.06, 0.5, dist)
      if (radial <= 0.001) continue

      const base = fbm(u * 2.6 + spec.seed, v * 2.6, 4)
      const wisp = fbm(u * 5.8 + base * 2.4, v * 5.8 + spec.seed * 1.3, 4)
      const density =
        smoothstep(0.24, 0.78, base) * radial * (0.48 + wisp * 1.25)
      const mixT = smoothstep(0.25, 0.78, base * 0.6 + wisp * 0.4)
      const idx = (py * size + px) * 4
      data[idx] = Math.round((spec.colorA[0] + (spec.colorB[0] - spec.colorA[0]) * mixT) * 255)
      data[idx + 1] = Math.round((spec.colorA[1] + (spec.colorB[1] - spec.colorA[1]) * mixT) * 255)
      data[idx + 2] = Math.round((spec.colorA[2] + (spec.colorB[2] - spec.colorA[2]) * mixT) * 255)
      data[idx + 3] = Math.round(Math.min(1, density * spec.opacity) * 255)
    }
  }
  ctx.putImageData(img, 0, 0)
  return new Texture(gl, {
    image: off,
    wrapS: gl.CLAMP_TO_EDGE,
    wrapT: gl.CLAMP_TO_EDGE,
    generateMipmaps: false,
    minFilter: gl.LINEAR,
    magFilter: gl.LINEAR,
  })
}

const TRAIL_VERTEX = /* glsl */ `
  attribute vec3 position;
  attribute float alpha;

  uniform mat4 modelViewMatrix;
  uniform mat4 projectionMatrix;

  varying float vAlpha;

  void main() {
    vAlpha = alpha;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const TRAIL_FRAGMENT = /* glsl */ `
  precision highp float;
  uniform vec3 uColor;
  varying float vAlpha;

  void main() {
    if (vAlpha <= 0.01) discard;
    gl_FragColor = vec4(uColor, vAlpha);
  }
`

const MAX_WARP_TRAILS = 150

const profiles = [
  { name: 'low', count: 420, fps: 30, cap: 1, clouds: 2 },
  { name: 'medium', count: 720, fps: 45, cap: 1.25, clouds: 3 },
  { name: 'high', count: 960, fps: 60, cap: 1.5, clouds: 3 },
  { name: 'ultra', count: 1600, fps: 60, cap: 2, clouds: 3 },
]

function createStars(gl, starsPerCell, dpr) {
  const cellCount = Math.ceil(STAR_DEPTH / CELL_SIZE) + 1
  const totalStars = starsPerCell * cellCount

  const starBaseX = new Float32Array(totalStars)
  const starBaseY = new Float32Array(totalStars)
  const starBaseZ = new Float32Array(totalStars)
  const starPos = new Float32Array(totalStars * 3)
  const starColors = new Float32Array(totalStars * 3)
  const starSizes = new Float32Array(totalStars)
  const starTwinkle = new Float32Array(totalStars)
  const starEnergy = new Float32Array(totalStars)

  // Exact ASTRAL star palette: icy white, sky blue, cyan, soft violet, rose, warm peach, cream
  const starPalette = [
    [0.85, 0.91, 1.0],  // #d9e8ff
    [0.55, 0.73, 1.0],  // #8cbbff
    [0.55, 0.84, 0.89], // #8bd7e4
    [0.71, 0.63, 0.91], // #b5a1e9
    [0.89, 0.65, 0.81], // #e2a6cf
    [0.94, 0.77, 0.63], // #efc4a1
    [1.0, 0.94, 0.85],  // #fff0d8
  ]

  const populatedCells = new Map()
  const cellCenter = { x: 0, y: 0, z: 0 }

  const fillCell = (slot, cellIndex) => {
    if (populatedCells.get(slot) === cellIndex) return
    populatedCells.set(slot, cellIndex)
    for (const key of ['color', 'size', 'twinklePhase']) {
      starGeometry.attributes[key].needsUpdate = true
    }
    sampleCameraPath((cellIndex + 0.5) * CELL_SIZE, cellCenter)
    const offset = slot * starsPerCell
    for (let i = 0; i < starsPerCell; i++) {
      const s = cellIndex * 9973 + i * 131
      const r1 = seeded(s)
      const r2 = seeded(s + 1)
      const r3 = seeded(s + 2)
      const r4 = seeded(s + 3)
      const r5 = seeded(s + 4)

      const idx = offset + i
      // Subtle galactic band concentration centered along the curved flight spline
      // so deep turns and bank angles never expose empty edges in the starfield.
      const inBand = i % 3 === 0
      const spreadX = inBand ? 2550 : 3350
      const spreadY = inBand ? 1400 : 2150
      const bandTilt = inBand ? (r1 - 0.5) * 480 : 0

      starBaseX[idx] = cellCenter.x + (r1 - 0.5) * spreadX
      starBaseY[idx] = cellCenter.y + (r2 - 0.5) * spreadY + bandTilt
      starBaseZ[idx] = cellIndex * CELL_SIZE + r3 * CELL_SIZE
      starPos[idx * 3] = starBaseX[idx]
      starPos[idx * 3 + 1] = starBaseY[idx]
      starPos[idx * 3 + 2] = -starBaseZ[idx]

      const c = starPalette[Math.floor(r4 * starPalette.length)]
      starColors[idx * 3] = c[0]
      starColors[idx * 3 + 1] = c[1]
      starColors[idx * 3 + 2] = c[2]

      starSizes[idx] = 6 + Math.pow(r5, 2.6) * 33
      starTwinkle[idx] = seeded(s + 5) * 10
      starEnergy[idx] = 0
    }
  }

  const starGeometry = new Geometry(gl, {
    position: { size: 3, data: starPos },
    color: { size: 3, data: starColors },
    size: { size: 1, data: starSizes },
    twinklePhase: { size: 1, data: starTwinkle },
    energy: { size: 1, data: starEnergy },
  })

  const starProgram = new Program(gl, {
    vertex: STAR_VERTEX,
    fragment: STAR_FRAGMENT,
    uniforms: { uDpr: { value: dpr }, uTime: { value: 0 }, uStarDepth: { value: STAR_DEPTH } },
    transparent: true,
    depthTest: true,
    depthWrite: false,
  })

  const starMesh = new Mesh(gl, {
    mode: gl.POINTS,
    frustumCulled: false,
    geometry: starGeometry,
    program: starProgram,
  })
  return {
    starBaseX,
    starBaseY,
    starBaseZ,
    starPos,
    starEnergy,
    fillCell,
    totalStars,
    cellCount,
    starGeometry,
    starProgram,
    starMesh,
  }
}

export default function Particles({ flight: flightRef, target, root, onWorldChange }) {
  const containerRef = useRef(null)
  const onWorldChangeRef = useRef(onWorldChange)
  useEffect(() => {
    onWorldChangeRef.current = onWorldChange
  }, [onWorldChange])
  useEffect(() => {
    const flight = flightRef.current
    const container = containerRef.current
    const host = root.current
    const canvas = document.createElement('canvas')
    let renderer
    try {
      if (
        !canvas.getContext('webgl2', { alpha: false, antialias: true, premultipliedAlpha: false }) &&
        !canvas.getContext('webgl', { alpha: false, antialias: true, premultipliedAlpha: false })
      ) {
        host.classList.add('fallback')
        return
      }
      renderer = new Renderer({
        canvas,
        dpr: Math.min(devicePixelRatio || 1, 1.5),
        alpha: false,
        antialias: true,
      })
      if (!renderer.gl) throw new Error('WebGL unavailable')
    } catch {
      host.classList.add('fallback')
      return
    }
    const gl = renderer.gl
    gl.clearColor(0.007, 0.011, 0.029, 1)
    container.appendChild(canvas)
    const camera = new Camera(gl, { fov: 50, near: 10, far: 5500 })
    const nebulaQuad = new Geometry(gl, {
      position: {
        size: 3,
        data: new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0]),
      },
      uv: {
        size: 2,
        data: new Float32Array([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1]),
      },
    })

    // Full-screen deep-space sky gradient (#040916 -> #03050d -> #090614)
    const backdropMesh = new Mesh(gl, {
      geometry: nebulaQuad,
      program: new Program(gl, {
        vertex: BACKDROP_VERTEX,
        fragment: backdropFragment,
        depthTest: false,
        depthWrite: false,
      }),
      frustumCulled: false,
    })

    // Balanced dark-space dust clouds (more depth than the original 2 faint blobs,
    // fewer and darker than the bright 4-layer wash). Galaxies intentionally removed.
    const nebulaSpecs = [
      {
        seed: 1.7,
        colorA: [0.03, 0.16, 0.28],
        colorB: [0.12, 0.44, 0.58],
        opacity: 0.15,
        x: -360,
        y: -120,
        z: -1550,
        scale: 1350,
        parallax: 0.0005,
      },
      {
        seed: 4.3,
        colorA: [0.11, 0.06, 0.24],
        colorB: [0.36, 0.23, 0.58],
        opacity: 0.16,
        x: 340,
        y: 120,
        z: -1900,
        scale: 1450,
        parallax: 0.00035,
      },
      {
        seed: 7.9,
        colorA: [0.18, 0.08, 0.16],
        colorB: [0.60, 0.34, 0.22],
        opacity: 0.10,
        x: 160,
        y: -150,
        z: -2150,
        scale: 1200,
        parallax: 0.00025,
      },
    ]

    const nebulae = nebulaSpecs.map((spec) => {
      const texture = bakeNebulaTexture(gl, spec)
      const program = new Program(gl, {
        vertex: NEBULA_VERTEX,
        fragment: NEBULA_FRAGMENT,
        uniforms: {
          uMap: { value: texture },
        },
        transparent: true,
        depthTest: false,
        depthWrite: false,
      })
      program.setBlendFunc(gl.SRC_ALPHA, gl.ONE)
      const mesh = new Mesh(gl, { geometry: nebulaQuad, program })
      mesh.scale.set(spec.scale * 1.18, spec.scale * 0.9, 1)
      return { spec, texture, program, mesh }
    })

    const meteorMesh = new Mesh(gl, {
      geometry: nebulaQuad,
      program: new Program(gl, {
        vertex: NEBULA_VERTEX,
        fragment: meteorFragment,
        uniforms: {
          uAge: { value: 0 },
          uLength: { value: 1 },
          uBrightness: { value: 1 },
          uKind: { value: 0 },
        },
        transparent: true,
        depthTest: true,
        depthWrite: false,
      }),
    })
    meteorMesh.program.setBlendFunc(gl.ONE, gl.ONE)

    const warpPos = new Float32Array(MAX_WARP_TRAILS * 2 * 3)
    const warpAlpha = new Float32Array(MAX_WARP_TRAILS * 2)
    const warpGeo = new Geometry(gl, {
      position: { size: 3, data: warpPos },
      alpha: { size: 1, data: warpAlpha },
    })
    const warpProg = new Program(gl, {
      vertex: TRAIL_VERTEX,
      fragment: TRAIL_FRAGMENT,
      uniforms: { uColor: { value: [0.55, 0.84, 0.98] } },
      transparent: true,
      depthTest: true,
      depthWrite: false,
    })
    const warpMesh = new Mesh(gl, {
      mode: gl.LINES,
      frustumCulled: false,
      geometry: warpGeo,
      program: warpProg,
    })

    const meteors = []
    let wave = null

    // Frame deadlines count actual draws, including skipped animation frames.
    let level = innerWidth < 600 || navigator.hardwareConcurrency <= 4 ? 1 : 2
    let profile = profiles[level]
    let stars = createStars(gl, profile.count, 1)
    let width,
      height,
      aspect,
      isMobile,
      rafId = 0,
      disposed = false
    let lastTime = 0,
      lastZ = flight.z,
      elapsed = 0,
      drift = 0
    let windowStart = 0,
      samples = 0,
      cooldown = 0,
      due = 0,
      lastPhase
    let nextMeteorAt = 0.7 + Math.random() * 1.1
    const pointer = { active: false, ndcX: 0, ndcY: 0, px: 0, py: 0 }
    const camAim = { x: 0, y: 0 }
    const poseTarget = {
      pathX: 0,
      pathY: 0,
      x: 0,
      y: 0,
      z: 0,
      yaw: 0,
      pitch: 0,
      roll: 0,
      curvatureX: 0,
      curvatureY: 0,
    }
    const camBasis = { rX: 1, rY: 0, rZ: 0, uX: 0, uY: 1, uZ: 0, fX: 0, fY: 0, fZ: -1 }
    const camState = {
      basis: camBasis,
      yaw: 0,
      pitch: 0,
      roll: 0,
      flow: 0.2,
      pathX: 0,
      pathY: 0,
      skyZ: flight.z,
      activeSpeed: 0,
    }
    let camX = 0,
      camY = 0,
      camZ = -flight.z,
      camYaw = 0,
      camPitch = 0,
      camRoll = 0,
      camFlow = 0.2,
      lastCamX = 0,
      lastCamY = 0,
      lastCamZ = -flight.z,
      camHistoryReady = false
    const wake = () => {
      if (!disposed && !document.hidden && !flight.paused && !rafId)
        rafId = requestAnimationFrame(renderFrame)
    }
    let station
    const zones = createSpaceZones(gl, nebulaQuad)
    const planets = makePlanets(gl, nebulaQuad, flight, target, wake)
    const resize = () => {
      width = container.clientWidth || innerWidth
      height = container.clientHeight || innerHeight
      aspect = width / height
      isMobile = width < 768 || matchMedia('(pointer:coarse)').matches
      renderer.dpr = Math.min(devicePixelRatio || 1, profile.cap, Math.sqrt(4500000 / (width * height)))
      renderer.setSize(width, height)
      stars.starProgram.uniforms.uDpr.value = renderer.dpr
      camera.perspective({ aspect })
      canvas.dataset.quality = profile.name
      wake()
    }
    function adjust(now) {
      if (now < cooldown || flight.phase !== 'HUB' || flight.reduced) {
        windowStart = samples = 0
        return
      }
      if (!windowStart) windowStart = now
      else samples++
      if (now - windowStart < 3500) return
      const fps = (samples * 1000) / (now - windowStart)
      canvas.dataset.fps = fps.toFixed(1)
      windowStart = samples = 0
      const next = fps < profile.fps * 0.77 ? level - 1 : fps >= profile.fps * 0.96 ? level + 1 : level
      if (!profiles[next] || next === level) return
      level = next
      profile = profiles[level]
      stars.starGeometry.remove()
      stars.starProgram.remove()
      stars = createStars(gl, profile.count, renderer.dpr)
      cooldown = now + 10000
      resize()
    }
    const events = new AbortController()
    const options = { signal: events.signal, passive: true }
    const clearPointer = () => {
      pointer.active = false
    }
    window.addEventListener(
      'pointermove',
      (e) => {
        pointer.px = e.clientX
        pointer.py = e.clientY
        pointer.ndcX = (e.clientX / width) * 2 - 1
        pointer.ndcY = 1 - (e.clientY / height) * 2
        pointer.active = true
      },
      options,
    )
    window.addEventListener(
      'pointerup',
      (e) => {
        if (e.pointerType !== 'mouse') clearPointer()
      },
      options,
    )
    window.addEventListener('pointerleave', clearPointer, options)
    window.addEventListener('pointercancel', clearPointer, options)
    window.addEventListener(
      'click',
      (e) => {
        if (
          flight.phase !== 'HUB' ||
          flight.paused ||
          flight.reduced ||
          e.target.closest('button,a,input,textarea,select,dialog,.surface,[role="button"]')
        )
          return
        wave = { x: e.clientX, y: e.clientY, age: 0 }
      },
      options,
    )
    document.addEventListener(
      'visibilitychange',
      () => {
        lastTime = windowStart = samples = 0
        camHistoryReady = false
        if (document.hidden) {
          cancelAnimationFrame(rafId)
          rafId = 0
        } else wake()
      },
      options,
    )
    canvas.addEventListener(
      'webglcontextlost',
      () => {
        disposed = true
        host.classList.add('fallback')
        canvas.hidden = true
        canvas.style.display = 'none'
      },
      options,
    )
    const observer = new ResizeObserver(resize)
    observer.observe(container)
    observer.observe(target.current)
    flight.wake = wake
    resize()

    function renderFrame(now) {
      rafId = 0
      if (disposed || document.hidden || flight.paused) {
        windowStart = samples = 0
        return
      }
      const { reduced, phase, zoom } = flight
      if (phase !== lastPhase) {
        lastPhase = phase
        due = now
      }
      const landed = phase === 'LANDED'
      if (!reduced) wake()
      if (!reduced && now < due - 2) return
      const interval = 1000 / (landed ? 12 : profile.fps)
      due = Math.max(now - interval * 0.75, due) + interval
      const dt = Math.min(0.12, Math.max(0.001, (now - lastTime) / 1000))
      lastTime = now
      adjust(now)
      if (!reduced) {
        elapsed += dt
        if (!landed) drift += dt * 15
      }
      const tSec = elapsed
      // Free-scroll inertial glide when exploring open space between planets.
      if (phase === 'HUB' && !flight.autopilot) {
        const easeZ = reduced ? 1 : 1 - Math.exp(-dt * 3.6)
        flight.z += (flight.targetZ - flight.z) * easeZ
        if (Math.abs(flight.targetZ - flight.z) < 0.15) flight.z = flight.targetZ
      }
      const skyZ = flight.z + drift + zoom * 750
      if (!camHistoryReady) lastZ = skyZ
      const activeSpeed = (skyZ - lastZ) / dt
      lastZ = skyZ
      const streakFactor = landed ? 0 : Math.abs(activeSpeed)

      // Update continuous planet proximity (1 = beside planet, 0 = deep open space)
      // so the UI smoothly fades into a calm deep-space drift state between worlds.
      if (phase === 'HUB' && !flight.autopilot) {
        const nearestSlot = Math.round(flight.z / WORLD_SPACING)
        const dist = Math.abs(flight.z - nearestSlot * WORLD_SPACING)
        const t = Math.min(1, Math.max(0, (dist - 360) / 420))
        const prox = 1 - t * t * (3 - 2 * t)
        flight.proximity = prox
        flight.story = prox
        host.style.setProperty('--story', prox.toFixed(3))
        host.style.setProperty('--drift', (1 - prox).toFixed(3))
        host.dataset.drift = prox < 0.3 ? 'open' : 'orbit'
        onWorldChangeRef.current?.(nearestSlot, prox)
      } else {
        host.style.setProperty('--drift', '0')
        host.dataset.drift = 'orbit'
      }
      const {
        starBaseX,
        starBaseY,
        starBaseZ,
        starPos,
        starEnergy,
        fillCell,
        totalStars,
        cellCount,
        starGeometry,
        starProgram,
        starMesh,
      } = stars
      if (phase !== 'HUB' && phase !== 'TRAVEL') {
        wave = null
        if (!flight.world.station) clearPointer()
      }
      if (wave && (wave.age += dt) > 1.1) wave = null
      const allowRepulsion = !reduced && pointer.active && (phase === 'HUB' || phase === 'TRAVEL')
      // Stronger cockpit look-around parallax when hovering in open deep space between planets.
      const driftLook = phase === 'HUB' ? 1 - flight.proximity : 0
      const smoothStep = (val, lo, hi) => {
        const k = Math.min(1, Math.max(0, (val - lo) / (hi - lo)))
        return k * k * (3 - 2 * k)
      }
      // Unleash full curved flight, banking, and vertical swells while scrolling
      // (forward or backward) or traveling between worlds; calm gently when parked
      // at a planet or diving/docking so hit targets stay rock-steady.
      const diveCalm = 1 - smoothStep(zoom, 0, 0.26)
      const speedBoost = smoothStep(Math.abs(activeSpeed), 40, 720)
      const openBlend = phase === 'TRAVEL' ? 1 : Math.max(1 - flight.proximity, speedBoost)
      const targetFlow = reduced ? 0 : diveCalm * (0.2 + 0.8 * openBlend)

      const aimSpanX = 48 + 54 * driftLook
      const aimSpanY = 32 + 38 * driftLook
      const targetAimX = allowRepulsion && !isMobile ? pointer.ndcX * aimSpanX : 0
      const targetAimY = allowRepulsion && !isMobile ? pointer.ndcY * aimSpanY : 0
      const aimEase = 1 - Math.exp(-dt * (driftLook > 0.3 ? 3.2 : 4))
      camAim.x += (targetAimX - camAim.x) * aimEase
      camAim.y += (targetAimY - camAim.y) * aimEase

      sampleCameraPose(skyZ, reduced ? 0 : tSec, poseTarget)
      const steerYaw = allowRepulsion && !isMobile ? -pointer.ndcX * (0.042 + 0.032 * driftLook) * diveCalm : 0
      const steerPitch = allowRepulsion && !isMobile ? pointer.ndcY * (0.028 + 0.022 * driftLook) * diveCalm : 0
      const steerRoll = allowRepulsion && !isMobile ? -pointer.ndcX * (0.032 + 0.028 * driftLook) * diveCalm : 0
      const speedRollScale = 1 + smoothStep(Math.abs(activeSpeed), 120, 1400) * 0.52

      const desiredFlow = targetFlow
      const desiredX = poseTarget.x * targetFlow + camAim.x
      const desiredY = poseTarget.y * targetFlow + camAim.y
      const desiredZ = -skyZ
      const desiredYaw = poseTarget.yaw * targetFlow + steerYaw
      const desiredPitch = poseTarget.pitch * targetFlow + steerPitch
      const desiredRoll =
        Math.tanh((poseTarget.roll * speedRollScale * targetFlow + steerRoll) / 0.34) * 0.34

      if (!camHistoryReady || reduced) {
        camFlow = desiredFlow
        camX = lastCamX = desiredX
        camY = lastCamY = desiredY
        camZ = lastCamZ = desiredZ
        camYaw = desiredYaw
        camPitch = desiredPitch
        camRoll = desiredRoll
        camHistoryReady = true
      } else {
        const flowEase = 1 - Math.exp(-dt * 3.0)
        const posEase = 1 - Math.exp(-dt * 3.8)
        const aimRotEase = 1 - Math.exp(-dt * 3.2)
        const rollEase = 1 - Math.exp(-dt * 2.8)
        camFlow += (desiredFlow - camFlow) * flowEase
        camX += (desiredX - camX) * posEase
        camY += (desiredY - camY) * posEase
        camZ = desiredZ
        camYaw += (desiredYaw - camYaw) * aimRotEase
        camPitch += (desiredPitch - camPitch) * aimRotEase
        camRoll += (desiredRoll - camRoll) * rollEase
      }

      const velX = (camX - lastCamX) / dt
      const velY = (camY - lastCamY) / dt
      const velZ = (camZ - lastCamZ) / dt
      lastCamX = camX
      lastCamY = camY
      lastCamZ = camZ
      const speedMag = Math.hypot(velX, velY, velZ)
      const invSpeed = speedMag > 1 ? 1 / speedMag : 0
      const velDirX = invSpeed ? velX * invSpeed : camBasis.fX
      const velDirY = invSpeed ? velY * invSpeed : camBasis.fY
      const velDirZ = invSpeed ? velZ * invSpeed : camBasis.fZ

      camera.position.set(camX, camY, camZ)
      camera.rotation.set(camPitch, camYaw, camRoll)
      computeCameraBasis(camPitch, camYaw, camRoll, camBasis)
      const { rX, rY, rZ, uX, uY, uZ, fX, fY, fZ } = camBasis

      camState.yaw = camYaw
      camState.pitch = camPitch
      camState.roll = camRoll
      camState.flow = camFlow
      camState.pathX = poseTarget.pathX * camFlow
      camState.pathY = poseTarget.pathY * camFlow
      camState.skyZ = skyZ
      camState.activeSpeed = activeSpeed

      // 2. Populate Spatial Cells & Star Repulsion
      const baseCell = Math.floor(skyZ / CELL_SIZE)
      for (let c = 0; c < cellCount; c++) {
        const cellIndex = baseCell + c
        const slot = ((cellIndex % cellCount) + cellCount) % cellCount
        fillCell(slot, cellIndex)
      }

      const shortDim = Math.min(width, height)
      const repelRadiusPx = shortDim * (isMobile ? 0.255 : 0.205)
      const maxRepelPx = isMobile ? 84 : 138
      const tanHalfFov = Math.tan((50 * Math.PI) / 360)

      let trailIdx = 0
      const showTrails = streakFactor > 120 && !reduced
      const spring = reduced ? 1 : 1 - Math.exp(-dt * 11)

      for (let i = 0; i < totalStars; i++) {
        const i3 = i * 3
        const bz = -starBaseZ[i]
        const baseDx = starBaseX[i] - camX
        const baseDy = starBaseY[i] - camY
        const baseDz = bz - camZ
        const viewZ = baseDx * fX + baseDy * fY + baseDz * fZ
        if (viewZ <= 0 || viewZ > STAR_DEPTH) continue
        const viewX = baseDx * rX + baseDy * rY + baseDz * rZ
        const viewY = baseDx * uX + baseDy * uY + baseDz * uZ
        let tx = starBaseX[i]
        let ty = starBaseY[i]
        let tz = bz
        let tEnergy = 0

        if ((allowRepulsion || wave) && viewZ > 60 && viewZ < STAR_DEPTH * 0.92) {
          const halfHWorld = viewZ * tanHalfFov
          const halfWWorld = halfHWorld * aspect
          const sx = (viewX / halfWWorld) * (width * 0.5) + width * 0.5
          const sy = (-viewY / halfHWorld) * (height * 0.5) + height * 0.5

          const dx = sx - pointer.px
          const dy = sy - pointer.py
          const distPx = Math.hypot(dx, dy)

          const depthFactor = 1 - viewZ / STAR_DEPTH
          const pxToWorld = (halfHWorld * 2) / Math.max(height, 1)
          let pushRight = 0
          let pushUp = 0
          if (wave) {
            const wx = sx - wave.x
            const wy = sy - wave.y
            const radius = Math.max(1, Math.hypot(wx, wy))
            const delta = (radius / shortDim - wave.age * 0.66) / 0.072
            const pulse = Math.exp(-delta * delta) * (1 - wave.age / 1.1)
            const push = (pulse * maxRepelPx * depthFactor * pxToWorld) / radius
            pushRight += wx * push
            pushUp -= wy * push
            tEnergy = pulse * 2
          }
          if (allowRepulsion && distPx < repelRadiusPx && distPx > 0.5) {
            const falloff = Math.pow(1 - distPx / repelRadiusPx, 1.5)
            const pushPx = falloff * maxRepelPx * depthFactor
            pushRight += (dx / distPx) * pushPx * pxToWorld
            pushUp -= (dy / distPx) * pushPx * pxToWorld
            tEnergy = Math.max(tEnergy, falloff * 1.65)
          }
          if (pushRight !== 0 || pushUp !== 0) {
            tx += pushRight * rX + pushUp * uX
            ty += pushRight * rY + pushUp * uY
            tz += pushRight * rZ + pushUp * uZ
          }
        }

        starPos[i3] += (tx - starPos[i3]) * spring
        starPos[i3 + 1] += (ty - starPos[i3 + 1]) * spring
        starPos[i3 + 2] += (tz - starPos[i3 + 2]) * spring
        starEnergy[i] += (tEnergy - starEnergy[i]) * spring

        if (
          showTrails &&
          trailIdx < MAX_WARP_TRAILS &&
          viewZ > 75 &&
          viewZ < 1200 &&
          Math.abs(viewX) < viewZ * tanHalfFov * aspect &&
          Math.abs(viewY) < viewZ * tanHalfFov
        ) {
          const w6 = trailIdx * 6
          const w2 = trailIdx * 2
          const len = Math.min(125, streakFactor * 0.058)
          warpPos[w6] = starPos[i3]
          warpPos[w6 + 1] = starPos[i3 + 1]
          warpPos[w6 + 2] = starPos[i3 + 2]
          warpPos[w6 + 3] = starPos[i3] + velDirX * len
          warpPos[w6 + 4] = starPos[i3 + 1] + velDirY * len
          warpPos[w6 + 5] = starPos[i3 + 2] + velDirZ * len
          const a = Math.min(0.48, (streakFactor - 120) / 1100)
          warpAlpha[w2] = a
          warpAlpha[w2 + 1] = 0.02
          trailIdx++
        }
      }

      for (let i = trailIdx; i < MAX_WARP_TRAILS; i++) {
        warpAlpha[i * 2] = 0
        warpAlpha[i * 2 + 1] = 0
      }

      starGeometry.attributes.position.needsUpdate = true
      starGeometry.attributes.energy.needsUpdate = true
      starProgram.uniforms.uTime.value = tSec
      warpGeo.attributes.position.needsUpdate = true
      warpGeo.attributes.alpha.needsUpdate = true

      // Pooled shooting stars & fiery bolides (up to 5 simultaneous, zero GC allocations).
      // Spawns lively streaks while drifting freely and tasteful occasional fireballs near planets.
      if (!reduced && meteors.length < 5 && elapsed >= nextMeteorAt && !showTrails) {
        const angle = (0.18 + Math.random() * 0.88) * (Math.random() < 0.82 ? -1 : 1)
        const speed = Math.min(width, height) * (0.62 + Math.random() * 0.72)
        const inKuiper = (((flight.z % (6 * WORLD_SPACING)) + 6 * WORLD_SPACING) % (6 * WORLD_SPACING)) > 11600
        const isWarm = Math.random() < 0.22
        meteors.push({
          age: 0,
          duration: (inKuiper ? 1.05 : 0.72) + Math.random() * 0.65,
          x: width * (Math.random() - 0.5) * 0.82,
          y: height * (Math.random() - 0.34) * 0.76,
          dx: Math.cos(angle) * (Math.random() < 0.5 ? -1 : 1),
          dy: Math.sin(angle),
          speed,
          length: isMobile
            ? (inKuiper ? 58 : 42) + 58 * Math.random()
            : (inKuiper ? 105 : 78) + 140 * Math.random(),
          brightness: 0.62 + 0.42 * Math.random(),
          kind: isWarm ? 1 : 0,
        })
        const drifting = phase === 'HUB' && flight.proximity < 0.5
        nextMeteorAt = elapsed + (drifting ? 1.0 + 1.4 * Math.random() : 2.1 + 2.4 * Math.random())
      }
      const unit = (1800 * tanHalfFov) / height
      for (let i = meteors.length - 1; i >= 0; i--) {
        const m = meteors[i]
        m.age += dt / m.duration
        if (m.age >= 1) meteors.splice(i, 1)
      }

      renderer.setDepthMask(true)
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)

      // 1. Deep-space navy/indigo sky gradient
      renderer.render({ scene: backdropMesh, camera, clear: false })

      // 2. Multi-layer volumetric nebulae aligned to the banked camera view with deep angular parallax
      nebulae.forEach((n, idx) => {
        if (idx >= profile.clouds) return
        const depth = -n.spec.z
        const driftX = reduced ? 0 : Math.sin(tSec * 0.065 + idx * 1.9) * 95
        const driftY = reduced ? 0 : Math.cos(tSec * 0.05 + idx * 1.5) * 65
        const scrollShiftX = Math.sin(skyZ * n.spec.parallax + idx * 1.7) * 280
        const scrollShiftY = Math.cos(skyZ * n.spec.parallax * 0.8 + idx * 1.3) * 165
        const offX = n.spec.x + driftX + scrollShiftX + camYaw * depth * 0.42 - camAim.x * 0.18
        const offY = n.spec.y + driftY + scrollShiftY - camPitch * depth * 0.36 - camAim.y * 0.18
        n.mesh.position.set(
          camX + fX * depth + rX * offX + uX * offY,
          camY + fY * depth + rY * offX + uY * offY,
          camZ + fZ * depth + rZ * offX + uZ * offY,
        )
        const spin = reduced ? 0 : tSec * 0.008 * (idx % 2 === 0 ? 1 : -1)
        n.mesh.quaternion.copy(camera.quaternion).rotateZ(spin)
        renderer.render({ scene: n.mesh, camera, clear: false })
      })

      // 3. Stars, warp streaks, and pooled shooting stars
      renderer.render({ scene: starMesh, camera, clear: false })
      if (showTrails) renderer.render({ scene: warpMesh, camera, clear: false })
      if (!reduced && meteors.length > 0) {
        const meteorDepth = 900
        for (let i = 0; i < meteors.length; i++) {
          const m = meteors[i]
          const shift = (m.age - 0.5) * m.speed - m.length * 0.5
          const offX = (m.x + m.dx * shift) * unit
          const offY = (m.y + m.dy * shift) * unit
          meteorMesh.quaternion.copy(camera.quaternion).rotateZ(Math.atan2(m.dy, m.dx))
          meteorMesh.scale.set((m.length + 20) * 0.5 * unit, 9 * unit, 1)
          meteorMesh.position.set(
            camX + fX * meteorDepth + rX * offX + uX * offY,
            camY + fY * meteorDepth + rY * offX + uY * offY,
            camZ + fZ * meteorDepth + rZ * offX + uZ * offY,
          )
          meteorMesh.program.uniforms.uAge.value = m.age
          meteorMesh.program.uniforms.uLength.value = m.length
          meteorMesh.program.uniforms.uBrightness.value = m.brightness
          meteorMesh.program.uniforms.uKind.value = m.kind
          renderer.render({ scene: meteorMesh, camera, clear: false })
        }
      }

      // 4. Distance-culled scientific zone props (Moon debris, Hubble, Asteroid Belt,
      //    Jupiter Io plasma torus & ions, Kuiper icy specks, Voyager 1)
      zones.draw(camera, flight, tSec, renderer.dpr, camAim, camState)

      // 5. Real 3D multi-planet corridor pass (far-to-near, with Mars Relay Satellite
      //    depth-sorted cleanly behind Mars on the far arc and in front on the near arc!)
      planets.draw(width, height, tSec, dt, camAim, camState, {
        onBeforePlanet(w, placement, pw, ph, pTime) {
          if (w.planet === 'Mars') {
            zones.drawMarsRelay(camera, flight, placement, pw, ph, pTime, camState, 'back')
          }
        },
        onAfterPlanet(w, placement, pw, ph, pTime) {
          if (w.planet === 'Mars') {
            zones.drawMarsRelay(camera, flight, placement, pw, ph, pTime, camState, 'front')
          }
        },
      })

      // 6. Space station pass when docking
      if (flight.world.station && zoom > 0.37 && (!landed || reduced || window.scrollY < height)) {
        station ??= createStation(gl)
        station.draw(flight, aspect, tSec, dt, pointer)
      }
    }

    return () => {
      disposed = true
      flight.wake = () => {}
      cancelAnimationFrame(rafId)
      events.abort()
      observer.disconnect()
      station?.dispose()
      zones.dispose()
      planets.dispose()
      for (const n of nebulae) gl.deleteTexture(n.texture.texture)
      for (const mesh of [
        backdropMesh,
        stars.starMesh,
        warpMesh,
        meteorMesh,
        ...nebulae.map((n) => n.mesh),
      ])
        mesh.program.remove()
      for (const geo of [stars.starGeometry, nebulaQuad, warpGeo]) geo.remove()
      canvas.remove()
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    }
  }, [flightRef, target, root])
  return <div ref={containerRef} className="particles-container" />
}
