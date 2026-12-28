import { Geometry, Mesh, Program, Texture } from 'ogl'
import { worlds } from '../../data/worlds'
import { sampleCameraPath, WORLD_SPACING } from '../../utils/spaceCamera'
import { loadGlb } from '../../utils/loadGlb'

const LOOP_LENGTH = worlds.length * WORLD_SPACING // 14400

// Wrap signed corridor delta into [-LOOP_LENGTH/2, +LOOP_LENGTH/2] so every
// zone (Moon debris, Hubble, Asteroid Belt, Io Torus, Kuiper Belt, Voyager 1)
// repeats cleanly as the user loops infinitely forward or backward.
function wrappedDelta(targetZ, camZ) {
  let d = (targetZ - camZ) % LOOP_LENGTH
  if (d > LOOP_LENGTH * 0.5) d -= LOOP_LENGTH
  if (d < -LOOP_LENGTH * 0.5) d += LOOP_LENGTH
  return d
}

function seeded(seed) {
  let t = (seed + 0x6d2b79f5) | 0
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

const smooth = (v, lo, hi) => {
  const t = Math.min(1, Math.max(0, (v - lo) / (hi - lo)))
  return t * t * (3 - 2 * t)
}

// ---------------------------------------------------------------------------
// Shared high-detail procedural OGL mesh builder (zero textures, 1 draw call)
// ---------------------------------------------------------------------------
function makePropBuilder() {
  const pos = []
  const norm = []
  const mat = [] // 0=dark chassis, 1=silver, 2=solar, 3=gold MLI, 4=white dish, 5=amber beacon, 6=rock, 7=optics/aperture, 8=cyan beacon
  const idx = []

  const normalize3 = (x, y, z) => {
    const l = Math.hypot(x, y, z) || 1
    return [x / l, y / l, z / l]
  }
  const cross3 = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ]

  function addBox(cx, cy, cz, w, h, d, kind, rx = 0, ry = 0, rz = 0) {
    const hw = w * 0.5
    const hh = h * 0.5
    const hd = d * 0.5
    const crx = Math.cos(rx), srx = Math.sin(rx)
    const cry = Math.cos(ry), sry = Math.sin(ry)
    const crz = Math.cos(rz), srz = Math.sin(rz)
    const rot = (x, y, z) => {
      const y1 = y * crx - z * srx
      const z1 = y * srx + z * crx
      const x2 = x * cry + z1 * sry
      const z2 = -x * sry + z1 * cry
      return [x2 * crz - y1 * srz, x2 * srz + y1 * crz, z2]
    }
    const faces = [
      [[0, 0, 1], [-hw, -hh, hd], [hw, -hh, hd], [hw, hh, hd], [-hw, hh, hd]],
      [[0, 0, -1], [hw, -hh, -hd], [-hw, -hh, -hd], [-hw, hh, -hd], [hw, hh, -hd]],
      [[1, 0, 0], [hw, -hh, hd], [hw, -hh, -hd], [hw, hh, -hd], [hw, hh, hd]],
      [[-1, 0, 0], [-hw, -hh, -hd], [-hw, -hh, hd], [-hw, hh, hd], [-hw, hh, -hd]],
      [[0, 1, 0], [-hw, hh, hd], [hw, hh, hd], [hw, hh, -hd], [-hw, hh, -hd]],
      [[0, -1, 0], [-hw, -hh, -hd], [hw, -hh, -hd], [hw, -hh, hd], [-hw, -hh, hd]],
    ]
    for (const [n, a, b, c, e] of faces) {
      const start = pos.length / 3
      const rn = rot(n[0], n[1], n[2])
      for (const v of [a, b, c, e]) {
        const rv = rot(v[0], v[1], v[2])
        pos.push(cx + rv[0], cy + rv[1], cz + rv[2])
        norm.push(rn[0], rn[1], rn[2])
        mat.push(kind)
      }
      idx.push(start, start + 1, start + 2, start, start + 2, start + 3)
    }
  }

  function addCylinder(cx, cy, cz, rTop, rBot, len, segs, kind, axis = 'z', capTop = true, capBot = true) {
    const hl = len * 0.5
    const toWorld = (x, y, z) => {
      if (axis === 'x') return [cx + z, cy + y, cz - x]
      if (axis === 'y') return [cx + x, cy + z, cz - y]
      return [cx + x, cy + y, cz + z]
    }
    const normWorld = (x, y, z) => {
      if (axis === 'x') return [z, y, -x]
      if (axis === 'y') return [x, z, -y]
      return [x, y, z]
    }
    const base = pos.length / 3
    for (let i = 0; i <= segs; i++) {
      const th = (i / segs) * Math.PI * 2
      const ct = Math.cos(th), st = Math.sin(th)
      const p0 = toWorld(ct * rBot, st * rBot, -hl)
      const p1 = toWorld(ct * rTop, st * rTop, hl)
      const n0 = normWorld(ct, st, (rBot - rTop) / Math.max(0.001, len))
      const n = normalize3(n0[0], n0[1], n0[2])
      pos.push(...p0, ...p1)
      norm.push(n[0], n[1], n[2], n[0], n[1], n[2])
      mat.push(kind, kind)
    }
    for (let i = 0; i < segs; i++) {
      const a = base + i * 2
      idx.push(a, a + 2, a + 3, a, a + 3, a + 1)
    }
    const caps = []
    if (capBot) caps.push([-hl, rBot, -1])
    if (capTop) caps.push([hl, rTop, 1])
    for (const [end, r, sgn] of caps) {
      if (r <= 0.001) continue
      const cIdx = pos.length / 3
      const cp = toWorld(0, 0, end)
      const cn = normWorld(0, 0, sgn)
      pos.push(...cp)
      norm.push(...cn)
      mat.push(kind)
      for (let i = 0; i <= segs; i++) {
        const th = (i / segs) * Math.PI * 2
        pos.push(...toWorld(Math.cos(th) * r, Math.sin(th) * r, end))
        norm.push(...cn)
        mat.push(kind)
      }
      for (let i = 0; i < segs; i++) {
        if (sgn > 0) idx.push(cIdx, cIdx + 1 + i, cIdx + 2 + i)
        else idx.push(cIdx, cIdx + 2 + i, cIdx + 1 + i)
      }
    }
  }

  // Smooth cylinder/frustum connecting any two exact 3D points (zero floating gaps)
  function addTube(p0, p1, r0, r1, segs, kind, capped = false) {
    const dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2]
    const len = Math.hypot(dx, dy, dz)
    if (len < 0.0001) return
    const dir = [dx / len, dy / len, dz / len]
    const ref = Math.abs(dir[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]
    const u = normalize3(...cross3(ref, dir))
    const v = cross3(dir, u)
    const slope = (r0 - r1) / len
    const base = pos.length / 3
    for (let i = 0; i <= segs; i++) {
      const th = (i / segs) * Math.PI * 2
      const ct = Math.cos(th), st = Math.sin(th)
      const rx = u[0] * ct + v[0] * st
      const ry = u[1] * ct + v[1] * st
      const rz = u[2] * ct + v[2] * st
      const n = normalize3(rx + dir[0] * slope, ry + dir[1] * slope, rz + dir[2] * slope)
      pos.push(p0[0] + rx * r0, p0[1] + ry * r0, p0[2] + rz * r0)
      pos.push(p1[0] + rx * r1, p1[1] + ry * r1, p1[2] + rz * r1)
      norm.push(n[0], n[1], n[2], n[0], n[1], n[2])
      mat.push(kind, kind)
    }
    for (let i = 0; i < segs; i++) {
      const a = base + i * 2
      idx.push(a, a + 2, a + 3, a, a + 3, a + 1)
    }
    if (capped) {
      for (const [pt, r, sgn] of [[p0, r0, -1], [p1, r1, 1]]) {
        if (r <= 0.0005) continue
        const cIdx = pos.length / 3
        pos.push(pt[0], pt[1], pt[2])
        norm.push(dir[0] * sgn, dir[1] * sgn, dir[2] * sgn)
        mat.push(kind)
        for (let i = 0; i <= segs; i++) {
          const th = (i / segs) * Math.PI * 2
          const ct = Math.cos(th), st = Math.sin(th)
          pos.push(pt[0] + (u[0] * ct + v[0] * st) * r, pt[1] + (u[1] * ct + v[1] * st) * r, pt[2] + (u[2] * ct + v[2] * st) * r)
          norm.push(dir[0] * sgn, dir[1] * sgn, dir[2] * sgn)
          mat.push(kind)
        }
        for (let i = 0; i < segs; i++) {
          if (sgn > 0) idx.push(cIdx, cIdx + 1 + i, cIdx + 2 + i)
          else idx.push(cIdx, cIdx + 2 + i, cIdx + 1 + i)
        }
      }
    }
  }

  // Smooth circular flange / structural collar / handrail ring
  function addTorusRing(cx, cy, cz, majorR, minorR, majorSegs, minorSegs, kind, axis = 'z') {
    const toWorld = (x, y, z) => {
      if (axis === 'x') return [cx + z, cy + y, cz - x]
      if (axis === 'y') return [cx + x, cy + z, cz - y]
      return [cx + x, cy + y, cz + z]
    }
    const normWorld = (x, y, z) => {
      if (axis === 'x') return [z, y, -x]
      if (axis === 'y') return [x, z, -y]
      return [x, y, z]
    }
    const base = pos.length / 3
    for (let i = 0; i <= majorSegs; i++) {
      const th = (i / majorSegs) * Math.PI * 2
      const ct = Math.cos(th), st = Math.sin(th)
      for (let j = 0; j <= minorSegs; j++) {
        const ph = (j / minorSegs) * Math.PI * 2
        const cp = Math.cos(ph), sp = Math.sin(ph)
        const r = majorR + minorR * cp
        pos.push(...toWorld(ct * r, st * r, minorR * sp))
        norm.push(...normWorld(ct * cp, st * cp, sp))
        mat.push(kind)
      }
    }
    const stride = minorSegs + 1
    for (let i = 0; i < majorSegs; i++) {
      for (let j = 0; j < minorSegs; j++) {
        const a = base + i * stride + j
        const b = a + stride
        idx.push(a, b, a + 1, a + 1, b, b + 1)
      }
    }
  }

  // True multi-ring curved parabolic dish with thickness & rim lip
  function addParabolicDish(cx, cy, cz, radius, depth, segs, rings, kind, backKind = kind, axis = 'z', flip = 1) {
    const toWorld = (x, y, z) => {
      if (axis === 'y') return [cx + x, cy + z * flip, cz - y]
      if (axis === 'x') return [cx + z * flip, cy + y, cz - x]
      return [cx + x, cy + y, cz + z * flip]
    }
    const normWorld = (x, y, z) => {
      if (axis === 'y') return [x, z * flip, -y]
      if (axis === 'x') return [z * flip, y, -x]
      return [x, y, z * flip]
    }
    const thick = Math.max(0.014, radius * 0.025)
    for (const side of [1, -1]) {
      const k = side > 0 ? kind : backKind
      const zOff = side > 0 ? 0 : -thick
      const base = pos.length / 3
      for (let ri = 0; ri <= rings; ri++) {
        const t = ri / rings
        const rr = t * radius
        const zz = depth * t * t - depth * 0.5 + zOff
        // Analytical normal of paraboloid z = (depth/R^2) * r^2
        const slope = (2 * depth * t) / Math.max(0.001, radius)
        for (let si = 0; si <= segs; si++) {
          const th = (si / segs) * Math.PI * 2
          const ct = Math.cos(th), st = Math.sin(th)
          pos.push(...toWorld(ct * rr, st * rr, zz))
          const n = normalize3(-ct * slope * side, -st * slope * side, side)
          norm.push(...normWorld(n[0], n[1], n[2]))
          mat.push(k)
        }
      }
      const stride = segs + 1
      for (let ri = 0; ri < rings; ri++) {
        for (let si = 0; si < segs; si++) {
          const a = base + ri * stride + si
          const b = a + stride
          if (side > 0) idx.push(a, a + 1, b, a + 1, b + 1, b)
          else idx.push(a, b, a + 1, a + 1, b, b + 1)
        }
      }
    }
    // Rim wall connecting front & back shells cleanly
    const rimBase = pos.length / 3
    for (let si = 0; si <= segs; si++) {
      const th = (si / segs) * Math.PI * 2
      const ct = Math.cos(th), st = Math.sin(th)
      const zTop = depth * 0.5
      pos.push(...toWorld(ct * radius, st * radius, zTop))
      pos.push(...toWorld(ct * radius, st * radius, zTop - thick))
      const n = normWorld(ct, st, 0)
      norm.push(n[0], n[1], n[2], n[0], n[1], n[2])
      mat.push(backKind, backKind)
    }
    for (let si = 0; si < segs; si++) {
      const a = rimBase + si * 2
      idx.push(a, a + 2, a + 3, a, a + 3, a + 1)
    }
  }

  return {
    addBox,
    addCylinder,
    addTube,
    addTorusRing,
    addParabolicDish,
    build(gl) {
      return new Geometry(gl, {
        position: { size: 3, data: new Float32Array(pos) },
        normal: { size: 3, data: new Float32Array(norm) },
        material: { size: 1, data: new Float32Array(mat) },
        index: { data: new Uint16Array(idx) },
      })
    },
  }
}

// High-resolution photorealistic cratered asteroid geometry (~936 tris) with
// asymmetric shape profiles, flat cleavage facets, impact basins, and exact normals.
function buildRockGeometry(gl, seedOffset = 1, stretch = [1.0, 0.86, 1.0]) {
  const lat = 18
  const lon = 26
  const pos = []
  const norm = []
  const mat = []
  const idx = []

  // Deterministic impact craters distributed across the sphere surface
  const craters = Array.from({ length: 8 }, (_, i) => {
    const s = seedOffset * 131 + i * 47
    const z = seeded(s) * 2 - 1
    const th = seeded(s + 11) * Math.PI * 2
    const sr = Math.sqrt(Math.max(0, 1 - z * z))
    return {
      dx: sr * Math.cos(th),
      dy: z,
      dz: sr * Math.sin(th),
      r: 0.22 + seeded(s + 23) * 0.28,
      depth: 0.09 + seeded(s + 31) * 0.09,
    }
  })

  // Random cleavage planes give realistic sharp stony/fractured asteroid silhouettes
  const planes = Array.from({ length: 3 }, (_, i) => {
    const s = seedOffset * 73 + i * 29
    const z = seeded(s) * 2 - 1
    const th = seeded(s + 7) * Math.PI * 2
    const sr = Math.sqrt(Math.max(0, 1 - z * z))
    return { nx: sr * Math.cos(th), ny: z, nz: sr * Math.sin(th), cut: 0.78 + seeded(s + 13) * 0.16 }
  })

  const displace = (x, y, z) => {
    const n1 = Math.sin(x * 2.5 + seedOffset) * Math.cos(y * 2.2 - seedOffset * 0.7)
    const n2 = Math.cos(z * 3.6 + x * 2.0 + seedOffset * 1.3)
    const ridge = 1 - Math.abs(Math.sin(y * 5.2 - z * 4.4 + x * 2.5 + seedOffset))
    const n3 = Math.sin(x * 8.1 + y * 6.9 - z * 7.2 + seedOffset * 0.5)
    const n4 = Math.cos(x * 14.0 - y * 12.6 + z * 13.4)
    let r = 1 + n1 * 0.15 + n2 * 0.09 + (ridge - 0.5) * 0.10 + n3 * 0.032 + n4 * 0.014

    // Carve parabolic crater bowls with sharp inner walls & subtle raised rims
    for (let i = 0; i < craters.length; i++) {
      const c = craters[i]
      const dot = Math.min(1, Math.max(-1, x * c.dx + y * c.dy + z * c.dz))
      const ang = Math.acos(dot)
      const q = ang / c.r
      if (q < 1.38) {
        if (q < 1.0) {
          r -= c.depth * Math.pow(1 - q * q, 1.45)
        }
        r += c.depth * 0.30 * Math.exp(-Math.pow((q - 1.0) / 0.16, 2))
      }
    }

    // Flatten slightly against random fracture cleavage planes
    for (let i = 0; i < planes.length; i++) {
      const pl = planes[i]
      const d = (x * pl.nx + y * pl.ny + z * pl.nz) * r
      if (d > pl.cut) {
        r *= 1 - (d - pl.cut) * 0.55
      }
    }
    return [x * r * stretch[0], y * r * stretch[1], z * r * stretch[2]]
  }

  const samplePoint = (phi, th) => {
    const sp = Math.sin(phi), cp = Math.cos(phi)
    return displace(sp * Math.cos(th), cp, sp * Math.sin(th))
  }

  const eps = 0.012
  for (let i = 0; i <= lat; i++) {
    const phi = (i / lat) * Math.PI
    for (let j = 0; j <= lon; j++) {
      const th = (j / lon) * Math.PI * 2
      const p = samplePoint(phi, th)
      const pP = samplePoint(Math.min(Math.PI - 0.001, phi + eps), th)
      const pT = samplePoint(phi, th + eps)
      const d1 = [pP[0] - p[0], pP[1] - p[1], pP[2] - p[2]]
      const d2 = [pT[0] - p[0], pT[1] - p[1], pT[2] - p[2]]
      let nx = d1[1] * d2[2] - d1[2] * d2[1]
      let ny = d1[2] * d2[0] - d1[0] * d2[2]
      let nz = d1[0] * d2[1] - d1[1] * d2[0]
      if (nx * p[0] + ny * p[1] + nz * p[2] < 0) {
        nx = -nx; ny = -ny; nz = -nz
      }
      const nl = Math.hypot(nx, ny, nz) || 1
      pos.push(...p)
      norm.push(nx / nl, ny / nl, nz / nl)
      mat.push(6)
    }
  }
  const stride = lon + 1
  for (let i = 0; i < lat; i++) {
    for (let j = 0; j < lon; j++) {
      const a = i * stride + j
      const b = a + stride
      idx.push(a, b, a + 1, a + 1, b, b + 1)
    }
  }
  return new Geometry(gl, {
    position: { size: 3, data: new Float32Array(pos) },
    normal: { size: 3, data: new Float32Array(norm) },
    material: { size: 1, data: new Float32Array(mat) },
    index: { data: new Uint16Array(idx) },
  })
}

// Impact Shatter Cone geometry (~840 tris): sharp conical rock wedge with
// radiating horsetail striation flutes fanning downward from a fractured apex.
function buildShatterConeGeometry(gl, seedOffset = 1) {
  const rings = 18
  const segs = 32
  const pos = []
  const norm = []
  const mat = []
  const idx = []

  const sampleCone = (v, th) => {
    // v = 0 at apex (+Y), v = 1 at wide fractured base (-Y)
    const y = 1.15 - v * 2.15
    // Gently flared parabolic profile with slight natural asymmetry
    const flare = Math.pow(v, 0.88) * (0.98 + 0.14 * Math.sin(th * 2.0 + seedOffset))
    // Iconic radiating shatter-cone "horsetail" flutes deepening toward the base
    const flute1 = Math.sin(th * 11.0 + v * 2.2 + seedOffset * 1.7)
    const flute2 = Math.sin(th * 23.0 - v * 1.6 + seedOffset * 0.9) * 0.5
    const sharpRidge = Math.pow(Math.abs(flute1), 0.72) * (flute1 >= 0 ? 1 : -1)
    const fracture = Math.sin(v * 7.5 + th * 3.0 + seedOffset) * 0.045
    const baseChip = v > 0.84 ? Math.sin(th * 5.0 + seedOffset * 2.1) * 0.10 * ((v - 0.84) / 0.16) : 0
    const r = Math.max(0.035, flare * (0.94 + sharpRidge * 0.065 + flute2 * 0.032 + fracture + baseChip))
    return [Math.cos(th) * r, y + baseChip * 0.45, Math.sin(th) * r * 0.88]
  }

  const epsV = 0.015
  const epsT = 0.02
  for (let i = 0; i <= rings; i++) {
    const v = i / rings
    for (let j = 0; j <= segs; j++) {
      const th = (j / segs) * Math.PI * 2
      const p = sampleCone(v, th)
      const pV = sampleCone(Math.min(1, v + epsV), th)
      const pT = sampleCone(v, th + epsT)
      const d1 = [pV[0] - p[0], pV[1] - p[1], pV[2] - p[2]]
      const d2 = [pT[0] - p[0], pT[1] - p[1], pT[2] - p[2]]
      let nx = d1[1] * d2[2] - d1[2] * d2[1]
      let ny = d1[2] * d2[0] - d1[0] * d2[2]
      let nz = d1[0] * d2[1] - d1[1] * d2[0]
      if (nx * p[0] + nz * p[2] < 0) {
        nx = -nx; ny = -ny; nz = -nz
      }
      const nl = Math.hypot(nx, ny, nz) || 1
      pos.push(...p)
      norm.push(nx / nl, ny / nl, nz / nl)
      mat.push(10)
    }
  }
  const stride = segs + 1
  for (let i = 0; i < rings; i++) {
    for (let j = 0; j < segs; j++) {
      const a = i * stride + j
      const b = a + stride
      idx.push(a, b, a + 1, a + 1, b, b + 1)
    }
  }
  // Fractured dark underside cap closing the cone cleanly
  const cIdx = pos.length / 3
  pos.push(0, -1.04, 0)
  norm.push(0, -1, 0)
  mat.push(10)
  for (let j = 0; j <= segs; j++) {
    const th = (j / segs) * Math.PI * 2
    const p = sampleCone(1, th)
    pos.push(p[0], p[1], p[2])
    norm.push(0, -1, 0)
    mat.push(10)
  }
  for (let j = 0; j < segs; j++) idx.push(cIdx, cIdx + 1 + j, cIdx + 2 + j)

  return new Geometry(gl, {
    position: { size: 3, data: new Float32Array(pos) },
    normal: { size: 3, data: new Float32Array(norm) },
    material: { size: 1, data: new Float32Array(mat) },
    index: { data: new Uint16Array(idx) },
  })
}

// Iron-Nickel Meteorite geometry (~936 tris) carved with smooth thumbprint
// regmaglypt ablation hollows & sharp metallic fusion-crust ridges.
function buildMeteoriteGeometry(gl, seedOffset = 3.1) {
  const lat = 18
  const lon = 26
  const pos = []
  const norm = []
  const mat = []
  const idx = []

  const hollows = Array.from({ length: 14 }, (_, i) => {
    const s = seedOffset * 197 + i * 53
    const z = seeded(s) * 2 - 1
    const th = seeded(s + 9) * Math.PI * 2
    const sr = Math.sqrt(Math.max(0, 1 - z * z))
    return {
      dx: sr * Math.cos(th),
      dy: z,
      dz: sr * Math.sin(th),
      r: 0.24 + seeded(s + 17) * 0.22,
      depth: 0.09 + seeded(s + 29) * 0.08,
    }
  })

  const sample = (phi, th) => {
    const sp = Math.sin(phi), cp = Math.cos(phi)
    const x = sp * Math.cos(th), y = cp, z = sp * Math.sin(th)
    let r = 1 + 0.14 * Math.sin(x * 2.2 + seedOffset) * Math.cos(z * 2.4 - seedOffset)
    r += 0.06 * Math.cos(y * 3.8 + x * 2.5)
    for (let i = 0; i < hollows.length; i++) {
      const h = hollows[i]
      const ang = Math.acos(Math.min(1, Math.max(-1, x * h.dx + y * h.dy + z * h.dz)))
      const q = ang / h.r
      if (q < 1.15) {
        r -= h.depth * Math.pow(Math.max(0, 1 - q * q), 1.6)
      }
    }
    return [x * r * 1.18, y * r * 0.80, z * r * 0.94]
  }

  const eps = 0.012
  for (let i = 0; i <= lat; i++) {
    const phi = (i / lat) * Math.PI
    for (let j = 0; j <= lon; j++) {
      const th = (j / lon) * Math.PI * 2
      const p = sample(phi, th)
      const pP = sample(Math.min(Math.PI - 0.001, phi + eps), th)
      const pT = sample(phi, th + eps)
      const d1 = [pP[0] - p[0], pP[1] - p[1], pP[2] - p[2]]
      const d2 = [pT[0] - p[0], pT[1] - p[1], pT[2] - p[2]]
      let nx = d1[1] * d2[2] - d1[2] * d2[1]
      let ny = d1[2] * d2[0] - d1[0] * d2[2]
      let nz = d1[0] * d2[1] - d1[1] * d2[0]
      if (nx * p[0] + ny * p[1] + nz * p[2] < 0) {
        nx = -nx; ny = -ny; nz = -nz
      }
      const nl = Math.hypot(nx, ny, nz) || 1
      pos.push(...p)
      norm.push(nx / nl, ny / nl, nz / nl)
      mat.push(9)
    }
  }
  const stride = lon + 1
  for (let i = 0; i < lat; i++) {
    for (let j = 0; j < lon; j++) {
      const a = i * stride + j
      const b = a + stride
      idx.push(a, b, a + 1, a + 1, b, b + 1)
    }
  }
  return new Geometry(gl, {
    position: { size: 3, data: new Float32Array(pos) },
    normal: { size: 3, data: new Float32Array(norm) },
    material: { size: 1, data: new Float32Array(mat) },
    index: { data: new Uint16Array(idx) },
  })
}

// High-detail procedural Hubble Space Telescope (~0 textures, crisp silhouette)
function buildHubbleGeometry(gl) {
  const b = makePropBuilder()
  // Forward Light Shield (32-segment smooth silver cylinder, open top for aperture baffle)
  b.addCylinder(0, 0, 0.42, 0.62, 0.62, 2.28, 32, 1, 'z', false, true)
  // Dark recessed interior aperture tube + deep glossy primary optics well
  b.addCylinder(0, 0, 1.38, 0.56, 0.56, 0.36, 28, 7, 'z', false, true)
  // Outer beveled bezel lip around the aperture opening
  b.addTorusRing(0, 0, 1.56, 0.59, 0.045, 32, 8, 1, 'z')
  // Secondary mirror spider cross & central baffle ring inside the opening
  b.addCylinder(0, 0, 1.32, 0.14, 0.14, 0.08, 16, 0, 'z')
  b.addBox(0, 0, 1.32, 1.08, 0.025, 0.03, 0)
  b.addBox(0, 0, 1.32, 0.025, 1.08, 0.03, 0)

  // Stepped Equipment Section collar + wider Aft Shroud (32 segs)
  b.addCylinder(0, 0, -0.78, 0.64, 0.87, 0.24, 32, 1, 'z')
  b.addCylinder(0, 0, -1.36, 0.88, 0.85, 0.96, 32, 1, 'z')
  // End dome fairing cap on the aft end
  b.addCylinder(0, 0, -1.89, 0.84, 0.68, 0.12, 28, 0, 'z')

  // Raised gold Kapton MLI thermal collars & structural stiffening rings
  b.addTorusRing(0, 0, 0.98, 0.635, 0.024, 32, 6, 1, 'z')
  b.addTorusRing(0, 0, 0.18, 0.635, 0.024, 32, 6, 1, 'z')
  b.addTorusRing(0, 0, -0.68, 0.66, 0.038, 32, 8, 3, 'z')
  b.addTorusRing(0, 0, -0.94, 0.885, 0.035, 32, 8, 3, 'z')
  b.addTorusRing(0, 0, -1.78, 0.86, 0.028, 32, 6, 3, 'z')
  b.addTorusRing(0, 0, 1.46, 0.635, 0.032, 32, 8, 3, 'z')

  // Aft instrument bay radiator doors & recessed thermal panels (8 radially placed)
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2
    const r = 0.885
    const x = Math.cos(a) * r
    const y = Math.sin(a) * r
    // Slight proud silver bay doors alternating with dark radiators / gold MLI patches
    const k = i % 4 === 0 ? 3 : i % 2 === 0 ? 1 : 0
    b.addBox(x, y, -1.36, 0.04, 0.34, 0.62, k, 0, 0, a)
    // Longitudinal handrail along forward tube
    if (i % 2 === 0) {
      b.addTube([Math.cos(a) * 0.67, Math.sin(a) * 0.67, -0.45], [Math.cos(a) * 0.67, Math.sin(a) * 0.67, 1.25], 0.014, 0.014, 6, 1)
    }
  }

  // Star tracker optical hoods on aft shroud (angled dark canisters with gold collars)
  for (const s of [-1, 1]) {
    b.addTube([s * 0.52, -0.68, -1.18], [s * 0.72, -0.95, -0.92], 0.09, 0.11, 12, 0, true)
    b.addTorusRing(s * 0.58, -0.76, -1.10, 0.095, 0.018, 12, 6, 3, 'z')
  }

  // Articulated Aperture Door hinged open with inner reflective liner + hinge struts
  b.addTube([-0.42, 0.59, 1.54], [-0.42, 0.59, 1.62], 0.04, 0.04, 8, 3, true)
  b.addTube([0.42, 0.59, 1.54], [0.42, 0.59, 1.62], 0.04, 0.04, 8, 3, true)
  b.addBox(0, 0.78, 1.98, 1.18, 0.06, 0.98, 1, -0.64, 0, 0)
  b.addBox(0, 0.74, 1.96, 1.06, 0.025, 0.86, 4, -0.64, 0, 0)
  b.addBox(0, 0.82, 2.00, 1.20, 0.025, 0.06, 3, -0.64, 0, 0)

  // Twin high-detail Solar Array Wings (rigid frame rails, yoke truss, dual blankets)
  for (const s of [-1, 1]) {
    // Rotary drive housing & cylindrical mount on light shield
    b.addCylinder(s * 0.72, 0, -0.22, 0.12, 0.12, 0.24, 14, 3, 'x')
    // Triangular mounting yoke connecting hub to solar wing frame
    b.addTube([s * 0.80, 0, -0.22], [s * 1.44, 0, -0.66], 0.028, 0.022, 8, 1)
    b.addTube([s * 0.80, 0, -0.22], [s * 1.44, 0, 0.22], 0.028, 0.022, 8, 1)
    b.addTube([s * 0.80, 0, -0.22], [s * 1.44, 0, -0.22], 0.038, 0.032, 8, 0)

    // Upper & lower photovoltaic panels separated by central spreader mast
    b.addBox(s * 2.66, 0, -0.22, 2.42, 0.038, 0.98, 2)
    // Aluminum frame perimeter rails & mid ribs
    b.addBox(s * 2.66, 0.025, -0.22, 2.48, 0.028, 0.065, 1)
    b.addBox(s * 1.44, 0.008, -0.22, 0.06, 0.065, 1.06, 1)
    b.addBox(s * 3.88, 0.008, -0.22, 0.06, 0.065, 1.06, 1)
    b.addBox(s * 2.66, 0.006, 0.285, 2.48, 0.052, 0.04, 1)
    b.addBox(s * 2.66, 0.006, -0.725, 2.48, 0.052, 0.04, 1)
    // Intermediate cross-stiffeners across the wing
    for (const dx of [1.96, 2.48, 3.00, 3.46]) {
      b.addBox(s * dx, 0.022, -0.22, 0.028, 0.022, 1.02, 1)
    }

    // Twin High-Gain Antenna (HGA) deployable masts & curved parabolic dishes
    const mastBase = [s * 0.62, s * 0.56, -0.96]
    const mastTip = [s * 0.88, s * 1.42, -0.96]
    b.addTube(mastBase, mastTip, 0.028, 0.022, 8, 1)
    b.addCylinder(mastTip[0], mastTip[1], mastTip[2], 0.055, 0.055, 0.12, 10, 0, 'y')
    b.addParabolicDish(mastTip[0], mastTip[1] + s * 0.06, mastTip[2], 0.34, 0.10, 20, 3, 4, 1, 'y', s)
    b.addTube([mastTip[0], mastTip[1] + s * 0.04, mastTip[2]], [mastTip[0], mastTip[1] + s * 0.26, mastTip[2]], 0.014, 0.010, 6, 0)
    b.addCylinder(mastTip[0], mastTip[1] + s * 0.26, mastTip[2], 0.032, 0.025, 0.05, 8, 3, 'y')
  }

  // Tiny telemetry status beacons (cyan on aft, amber on forward lip)
  b.addCylinder(0, -0.91, -1.36, 0.042, 0.042, 0.04, 8, 8, 'y')
  b.addCylinder(0, -0.66, 1.46, 0.035, 0.035, 0.04, 8, 5, 'y')

  return b.build(gl)
}

// High-detail procedural Voyager 1 (~0 textures, crisp silhouette)
function buildVoyagerGeometry(gl) {
  const b = makePropBuilder()
  // Iconic 3.7m white parabolic High-Gain Antenna dish (32 segs x 5 rings, ribbed shell)
  b.addParabolicDish(0, 0, 0.56, 2.02, 0.48, 32, 5, 4, 1, 'z', 1)
  // Rim stiffener ring & central feed horn base ring
  b.addTorusRing(0, 0, 0.80, 2.01, 0.026, 32, 8, 1, 'z')
  b.addTorusRing(0, 0, 0.34, 0.68, 0.028, 24, 6, 0, 'z')

  // Radial structural truss ribs underneath the dish
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2
    b.addTube(
      [Math.cos(a) * 0.58, Math.sin(a) * 0.58, 0.30],
      [Math.cos(a) * 1.88, Math.sin(a) * 1.88, 0.68],
      0.020, 0.015, 6, 0,
    )
  }

  // Subreflector dome & dual-band feed horn connected by exact point-to-point tripod struts
  const apex = [0, 0, 1.44]
  b.addCylinder(0, 0, 1.40, 0.16, 0.22, 0.20, 16, 0, 'z')
  b.addCylinder(0, 0, 1.24, 0.12, 0.16, 0.12, 16, 3, 'z')
  b.addTorusRing(0, 0, 1.48, 0.18, 0.022, 16, 6, 1, 'z')
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.3
    const foot = [Math.cos(a) * 1.38, Math.sin(a) * 1.38, 0.52]
    b.addTube(foot, [Math.cos(a) * 0.18, Math.sin(a) * 0.18, 1.42], 0.026, 0.020, 8, 1)
    // Secondary brace from mid-dish
    b.addTube([Math.cos(a) * 0.72, Math.sin(a) * 0.72, 0.36], [(foot[0] + apex[0]) * 0.45, (foot[1] + apex[1]) * 0.45, 1.02], 0.014, 0.014, 6, 0)
  }

  // Detailed 10-sided decagonal bus housing behind the dish
  b.addCylinder(0, 0, -0.22, 0.76, 0.76, 0.56, 10, 0, 'z')
  b.addTorusRing(0, 0, 0.05, 0.77, 0.032, 10, 6, 1, 'z')
  b.addTorusRing(0, 0, -0.49, 0.77, 0.032, 10, 6, 1, 'z')
  // Rear bus core cap details (thermal blanket disc, structural ring, hydrazine thruster hub)
  b.addCylinder(0, 0, -0.51, 0.62, 0.62, 0.03, 10, 1, 'z')
  b.addTorusRing(0, 0, -0.525, 0.44, 0.024, 20, 6, 3, 'z')
  b.addCylinder(0, 0, -0.535, 0.24, 0.28, 0.05, 16, 0, 'z')
  b.addCylinder(0, 0, -0.565, 0.10, 0.13, 0.04, 12, 1, 'z')
  for (let r = 0; r < 6; r++) {
    const ra = (r / 6) * Math.PI * 2
    b.addTube([Math.cos(ra) * 0.24, Math.sin(ra) * 0.24, -0.525], [Math.cos(ra) * 0.68, Math.sin(ra) * 0.68, -0.51], 0.016, 0.016, 6, 1)
  }
  // Recessed thermal louver / avionics bays around the decagonal hull
  for (let i = 0; i < 10; i++) {
    const a = ((i + 0.5) / 10) * Math.PI * 2
    const r = 0.735
    if (i === 0) continue // reserve face for Golden Record
    b.addBox(Math.cos(a) * r, Math.sin(a) * r, -0.22, 0.04, 0.32, 0.36, i % 3 === 0 ? 3 : 1, 0, 0, a)
  }
  // Iconic Golden Record mounted cleanly on the bus side
  b.addCylinder(0.75, 0, -0.22, 0.21, 0.21, 0.05, 24, 3, 'x')
  b.addCylinder(0.78, 0, -0.22, 0.06, 0.06, 0.025, 12, 0, 'x')

  // Triangulated truss Magnetometer Boom stretching far left (3 parallel rails + cross struts)
  const mLen = 4.2
  const mStart = -0.78
  const mY = 0.24
  const mZ = -0.30
  const mOff = [[0, 0.07], [0.06, -0.05], [-0.06, -0.05]]
  for (const [oy, oz] of mOff) {
    b.addTube([mStart, mY + oy, mZ + oz], [mStart - mLen, mY + oy * 0.65, mZ + oz * 0.65], 0.012, 0.009, 6, 1)
  }
  for (let s = 0; s <= 12; s++) {
    const t = s / 12
    const bx = mStart - t * mLen
    const sc = 1 - t * 0.35
    for (let k = 0; k < 3; k++) {
      const pA = [bx, mY + mOff[k][0] * sc, mZ + mOff[k][1] * sc]
      const pB = [bx, mY + mOff[(k + 1) % 3][0] * sc, mZ + mOff[(k + 1) % 3][1] * sc]
      b.addTube(pA, pB, 0.008, 0.008, 4, 1)
    }
  }
  // Magnetometer sensor canisters (mid & end)
  b.addBox(mStart - mLen * 0.55, mY, mZ, 0.16, 0.14, 0.14, 3)
  b.addCylinder(mStart - mLen - 0.08, mY, mZ, 0.09, 0.11, 0.22, 12, 0, 'x')

  // RTG Nuclear Power Boom on right with 3 finned cooling canisters
  b.addTube([0.70, -0.18, -0.34], [2.85, -0.34, -0.38], 0.042, 0.036, 10, 0)
  for (let k = 0; k < 3; k++) {
    const rx = 1.62 + k * 0.48
    const ry = -0.25 - k * 0.04
    const rz = -0.36 - k * 0.01
    b.addCylinder(rx, ry, rz, 0.17, 0.17, 0.38, 16, 0, 'x')
    b.addTorusRing(rx - 0.13, ry, rz, 0.185, 0.018, 16, 6, 1, 'x')
    b.addTorusRing(rx + 0.13, ry, rz, 0.185, 0.018, 16, 6, 1, 'x')
    // Cooling radiator fins
    for (let f = 0; f < 4; f++) {
      const fa = (f / 4) * Math.PI * 2 + 0.4
      b.addBox(rx, ry + Math.cos(fa) * 0.21, rz + Math.sin(fa) * 0.21, 0.34, 0.025, 0.08, 1, fa, 0, 0)
    }
  }

  // Science Scan Platform Boom angled downward-left with optical lenses
  b.addTube([-0.48, -0.58, -0.32], [-1.22, -1.58, -0.38], 0.045, 0.038, 10, 1)
  b.addBox(-1.28, -1.66, -0.38, 0.46, 0.38, 0.34, 0, 0.12, 0.18, 0.35)
  b.addBox(-1.32, -1.56, -0.20, 0.34, 0.12, 0.08, 3, 0.12, 0.18, 0.35)
  // Camera barrels with dark glossy glass optics
  b.addCylinder(-1.16, -1.78, -0.18, 0.08, 0.09, 0.20, 12, 1, 'z')
  b.addCylinder(-1.16, -1.78, -0.07, 0.06, 0.06, 0.03, 12, 7, 'z')
  b.addCylinder(-1.40, -1.72, -0.18, 0.06, 0.07, 0.18, 12, 1, 'z')
  b.addCylinder(-1.40, -1.72, -0.08, 0.045, 0.045, 0.03, 12, 7, 'z')

  // Twin ultra-thin Plasma Wave (PWS) whip antennas in iconic V shape
  b.addTube([0.08, -0.68, -0.42], [1.95, -2.55, -0.52], 0.012, 0.006, 6, 1)
  b.addTube([-0.08, -0.68, -0.42], [-2.15, -2.10, -0.55], 0.012, 0.006, 6, 1)

  // Pulsing status beacons (amber on top bus, subtle cyan on underside)
  b.addCylinder(0, 0.48, -0.54, 0.048, 0.048, 0.06, 10, 5, 'z')
  b.addCylinder(0, -0.48, -0.54, 0.036, 0.036, 0.05, 10, 8, 'z')

  return b.build(gl)
}

// Compact procedural Satellite Module (inspired by skfb.ly/oBTV8 / Mars Reconnaissance Orbiter)
function buildRelaySatGeometry(gl) {
  const b = makePropBuilder()
  // Octagonal gold-foil MLI spacecraft bus + silver adapter rings
  b.addCylinder(0, 0, 0, 0.56, 0.52, 0.78, 8, 3, 'z')
  b.addTorusRing(0, 0, 0.36, 0.56, 0.028, 8, 6, 1, 'z')
  b.addTorusRing(0, 0, -0.36, 0.53, 0.028, 8, 6, 1, 'z')
  // Side avionics radiator panels
  for (const s of [-1, 1]) {
    b.addBox(0, s * 0.55, 0, 0.48, 0.06, 0.52, 1)
  }
  // Parabolic High-Gain communications dish mounted on gimbal mast above bus
  b.addTube([0, 0.52, -0.10], [0, 0.96, -0.10], 0.04, 0.032, 8, 1)
  b.addParabolicDish(0, 1.02, -0.10, 0.62, 0.17, 24, 3, 4, 1, 'y', 1)
  b.addTube([0, 0.98, -0.10], [0, 1.38, -0.10], 0.018, 0.012, 6, 0)
  b.addCylinder(0, 1.38, -0.10, 0.045, 0.035, 0.06, 10, 3, 'y')
  // Twin articulated solar array wings with yoke booms & aluminum frame rails
  for (const s of [-1, 1]) {
    b.addCylinder(s * 0.60, 0, 0, 0.09, 0.09, 0.16, 10, 0, 'x')
    b.addTube([s * 0.65, 0, 0], [s * 1.12, 0, 0.24], 0.022, 0.018, 6, 1)
    b.addTube([s * 0.65, 0, 0], [s * 1.12, 0, -0.24], 0.022, 0.018, 6, 1)
    b.addBox(s * 1.98, 0, 0, 1.72, 0.035, 0.68, 2)
    b.addBox(s * 1.98, 0.022, 0.35, 1.76, 0.032, 0.035, 1)
    b.addBox(s * 1.98, 0.022, -0.35, 1.76, 0.032, 0.035, 1)
    b.addBox(s * 1.12, 0.01, 0, 0.045, 0.048, 0.72, 1)
    b.addBox(s * 2.84, 0.01, 0, 0.045, 0.048, 0.72, 1)
  }
  // Nadir camera optics + omni whip + pulsing cyan telemetry LED
  b.addCylinder(0, -0.20, 0.48, 0.12, 0.13, 0.24, 12, 1, 'z')
  b.addCylinder(0, -0.20, 0.60, 0.09, 0.09, 0.03, 12, 7, 'z')
  b.addTube([0.24, -0.52, -0.18], [0.42, -1.24, -0.32], 0.012, 0.008, 6, 1)
  b.addCylinder(0, -0.59, 0.12, 0.035, 0.035, 0.04, 8, 8, 'y')
  return b.build(gl)
}

const PROP_VERTEX = /* glsl */ `
  attribute vec3 position;
  attribute vec3 normal;
  attribute float material;
  uniform mat4 modelViewMatrix;
  uniform mat4 projectionMatrix;
  uniform mat3 normalMatrix;
  varying vec3 vNormal;
  varying vec3 vView;
  varying vec3 vLocal;
  varying float vKind;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalMatrix * normal;
    vView = -mv.xyz;
    vLocal = position;
    vKind = material;
    gl_Position = projectionMatrix * mv;
  }
`

const PROP_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec3 vNormal;
  varying vec3 vView;
  varying vec3 vLocal;
  varying float vKind;
  uniform float uTime;
  uniform float uOpacity;
  uniform float uHeat;
  uniform vec3 uTint;

  float hash21(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  void main() {
    vec3 n = normalize(vNormal);
    vec3 eye = normalize(vView);
    if (dot(n, eye) < 0.0) n = -n;

    vec3 keyDir = normalize(vec3(0.74, 0.56, 0.44));
    vec3 fillDir = normalize(vec3(-0.62, -0.58, 0.35));

    vec3 base = vec3(0.11, 0.13, 0.18);
    float specPow = 28.0;
    float specAmp = 0.28;
    float ambient = 0.11;
    vec3 rimCol = vec3(0.56, 0.76, 1.0);
    float rimAmp = 0.28;

    if (vKind > 0.5 && vKind < 1.5) {
      // Crisp brushed aerospace aluminum / thermal silver with sharp seam lines
      float seam = smoothstep(0.45, 0.495, abs(fract(vLocal.z * 2.8) - 0.5));
      float brushed = 0.92 + 0.08 * sin(vLocal.z * 78.0 + vLocal.x * 28.0);
      base = vec3(0.78, 0.83, 0.90) * brushed * (1.0 - seam * 0.28);
      specPow = 68.0;
      specAmp = 0.92;
      rimAmp = 0.46;
    } else if (vKind > 1.5 && vKind < 2.5) {
      // High-res dual-scale photovoltaic solar cells + crisp silver busbars
      vec2 cellUv = vLocal.xz * 8.5;
      vec2 cellId = floor(cellUv);
      vec2 cellF = abs(fract(cellUv) - 0.5);
      float cellBorder = smoothstep(0.40, 0.47, max(cellF.x, cellF.y));
      float microBus = smoothstep(0.40, 0.48, abs(fract(vLocal.x * 34.0) - 0.5));
      float varTone = 0.84 + 0.30 * hash21(cellId);
      vec3 silicon = vec3(0.03, 0.15, 0.46) * varTone;
      silicon += vec3(0.05, 0.12, 0.28) * pow(1.0 - max(0.0, dot(n, eye)), 2.0);
      base = mix(silicon, vec3(0.66, 0.84, 1.0), max(cellBorder * 0.92, microBus * 0.45));
      specPow = 84.0;
      specAmp = 1.15;
      rimCol = vec3(0.46, 0.80, 1.0);
      rimAmp = 0.54;
    } else if (vKind > 2.5 && vKind < 3.5) {
      // Crinkled gold Kapton MLI foil (sharp faceted micro-normal perturbation)
      vec3 crinkle = vec3(
        sin(vLocal.x * 41.0 + vLocal.z * 27.0),
        cos(vLocal.y * 45.0 - vLocal.x * 23.0),
        sin(vLocal.z * 37.0 + vLocal.y * 31.0)
      );
      n = normalize(n + crinkle * 0.24);
      float groove = 0.88 + 0.12 * sin(length(vLocal.yz) * 64.0);
      base = vec3(0.98, 0.74, 0.24) * groove;
      specPow = 54.0;
      specAmp = 1.12;
      rimCol = vec3(1.0, 0.84, 0.44);
      rimAmp = 0.44;
    } else if (vKind > 3.5 && vKind < 4.5) {
      // Satin white ceramic HGA dish with crisp concentric rib bands
      float rib = smoothstep(0.40, 0.49, abs(fract(length(vLocal.xy) * 4.2) - 0.5));
      base = vec3(0.93, 0.96, 1.0) * (1.0 - rib * 0.16);
      specPow = 28.0;
      specAmp = 0.34;
      ambient = 0.17;
      rimAmp = 0.36;
    } else if (vKind > 4.5 && vKind < 5.5) {
      // Pulsing amber-red navigation beacon
      float pulse = 0.45 + 0.55 * sin(uTime * 3.6);
      gl_FragColor = vec4(vec3(1.0, 0.32, 0.12) * (0.85 + pulse * 0.95), uOpacity);
      return;
    } else if (vKind > 5.5 && vKind < 6.5) {
      // Photorealistic asteroid regolith: crisp grit, fracture strata, deep shadowed craters
      float p1 = sin(vLocal.x * 7.8 + vLocal.y * 6.1) * cos(vLocal.z * 7.1 - vLocal.x * 3.4);
      float p2 = sin(vLocal.y * 18.0 - vLocal.z * 16.2 + vLocal.x * 12.4) * 0.5 + 0.5;
      float p3 = cos(vLocal.x * 36.0 + vLocal.z * 31.5 - vLocal.y * 28.0) * 0.5 + 0.5;
      float strata = 0.5 + 0.5 * sin(vLocal.y * 13.5 + p1 * 1.6);
      float heightAO = smoothstep(0.62, 1.15, length(vLocal));
      float micro = 0.68 + 0.24 * (p1 * 0.5 + 0.5) + 0.16 * p2 + 0.06 * p3;
      vec3 bump = vec3(
        sin(vLocal.x * 29.0 + vLocal.z * 19.0) + 0.5 * cos(vLocal.y * 47.0),
        cos(vLocal.y * 31.0 - vLocal.x * 21.0) + 0.5 * sin(vLocal.z * 43.0),
        sin(vLocal.z * 27.0 + vLocal.y * 23.0) + 0.5 * cos(vLocal.x * 41.0)
      );
      n = normalize(n + bump * 0.16);
      vec3 dustyRim = uTint * 1.22;
      vec3 darkBasalt = uTint * 0.40;
      base = mix(darkBasalt, dustyRim, clamp(heightAO * 0.78 + strata * 0.22, 0.0, 1.0)) * micro;
      // High-contrast vacuum sunlight with stark dark side (not washed out!)
      specPow = 18.0;
      specAmp = 0.09 + p3 * 0.06;
      ambient = 0.045 + heightAO * 0.03;
      rimAmp = 0.12;
    } else if (vKind > 6.5 && vKind < 7.5) {
      // Deep glossy optical lens / interior telescope baffle
      base = vec3(0.015, 0.03, 0.07);
      specPow = 96.0;
      specAmp = 1.15;
      ambient = 0.04;
      rimCol = vec3(0.35, 0.78, 1.0);
      rimAmp = 0.55;
    } else if (vKind > 7.5 && vKind < 8.5) {
      // Pulsing cyan telemetry beacon
      float pulse = 0.5 + 0.5 * sin(uTime * 2.8 + 1.4);
      gl_FragColor = vec4(vec3(0.28, 0.86, 1.0) * (0.8 + pulse * 0.95), uOpacity);
      return;
    } else if (vKind > 8.5 && vKind < 9.5) {
      // Iron-nickel meteorite fusion crust: dark gunmetal ridges + silver glint + subtle rust in hollows
      float hollow = 1.0 - smoothstep(0.68, 1.05, length(vLocal));
      float grain = 0.86 + 0.24 * sin(vLocal.x * 26.0 + vLocal.z * 21.0) * cos(vLocal.y * 23.0);
      vec3 metal = vec3(0.28, 0.30, 0.34) * grain;
      vec3 rustHollow = vec3(0.18, 0.12, 0.09);
      base = mix(metal, rustHollow, hollow * 0.65);
      specPow = 58.0;
      specAmp = 0.82 * (1.0 - hollow * 0.65);
      ambient = 0.05;
      rimCol = vec3(0.72, 0.78, 0.88);
      rimAmp = 0.24;
    } else if (vKind > 9.5) {
      // Shatter Cone impact rock: sharp radiating horsetail striations + iron-oxide dust in grooves
      float ang = atan(vLocal.z, vLocal.x);
      float rays = 0.5 + 0.5 * sin(ang * 19.0 + vLocal.y * 2.8);
      float microRay = 0.5 + 0.5 * sin(ang * 47.0 - vLocal.y * 4.5);
      float bed = 0.90 + 0.10 * sin(vLocal.y * 21.0);
      vec3 crest = uTint * 1.28;
      vec3 groove = uTint * 0.42;
      base = mix(groove, crest, clamp(rays * 0.68 + microRay * 0.32, 0.0, 1.0)) * bed;
      vec3 rayBump = vec3(-sin(ang) * (rays - 0.5), 0.0, cos(ang) * (rays - 0.5));
      n = normalize(n + rayBump * 0.28);
      specPow = 22.0;
      specAmp = 0.16;
      ambient = 0.06;
      rimCol = vec3(0.84, 0.74, 0.66);
      rimAmp = 0.18;
    }

    float diff = max(0.0, dot(n, keyDir));
    float fill = max(0.0, dot(n, fillDir));
    vec3 halfVec = normalize(keyDir + eye);
    float spec = pow(max(0.0, dot(n, halfVec)), specPow) * specAmp;
    float rim = pow(1.0 - max(0.0, dot(n, eye)), 3.0) * rimAmp;

    vec3 keyCol = vec3(1.0, 0.97, 0.92);
    vec3 fillCol = vec3(0.22, 0.38, 0.64);
    vec3 col = base * (ambient + diff * keyCol * 1.05 + fill * fillCol * 0.28) + keyCol * spec + rimCol * rim;
    if (uHeat > 0.01) {
      // Irregular domain-warped volcanic magma crack (zero honeycomb grid look)
      vec3 q = vLocal + 0.36 * vec3(
        sin(vLocal.y * 4.3 + vLocal.z * 3.1),
        cos(vLocal.z * 4.9 - vLocal.x * 3.7),
        sin(vLocal.x * 5.2 + vLocal.y * 2.9)
      );
      float v1 = abs(sin(q.x * 3.4 + q.z * 2.1) * cos(q.y * 3.1 - q.x * 1.8));
      float crack = 1.0 - smoothstep(0.0, 0.085, v1);
      float patchMask = smoothstep(0.15, 0.72, sin(q.y * 2.6 + q.z * 2.2));
      float pulse = 0.78 + 0.22 * sin(uTime * 1.5 + vLocal.x * 2.4);
      vec3 ember = mix(vec3(0.58, 0.10, 0.02), vec3(1.0, 0.46, 0.08), crack * 0.7);
      col += ember * crack * patchMask * pulse * uHeat;
    }
    gl_FragColor = vec4(col, uOpacity);
  }
`

const BELT_VERTEX = /* glsl */ `
  attribute vec3 position;
  attribute vec3 color;
  attribute float size;
  uniform mat4 modelViewMatrix;
  uniform mat4 projectionMatrix;
  uniform float uDpr;
  uniform float uTime;
  varying vec3 vColor;
  varying float vFade;
  void main() {
    vColor = color;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    float dist = max(-mv.z, 20.0);
    vFade = smoothstep(50.0, 260.0, dist) * (1.0 - smoothstep(1800.0, 2800.0, dist));
    float tw = 0.72 + 0.28 * sin(uTime * 2.1 + position.x * 0.03 + position.y * 0.05);
    gl_PointSize = clamp(size * uDpr * sqrt(900.0 / dist) * tw, 1.4 * uDpr, 12.0 * uDpr);
    gl_Position = projectionMatrix * mv;
  }
`

const BELT_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec3 vColor;
  varying float vFade;
  uniform float uOpacity;
  void main() {
    if (vFade * uOpacity <= 0.005) discard;
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    if (d > 0.5) discard;
    float core = exp(-d * d * 18.0);
    gl_FragColor = vec4(vColor, core * vFade * uOpacity);
  }
`

// Pre-baked Io plasma torus glow texture (single lookup per pixel, zero noise cost)
function bakePlasmaTorusTexture(gl, size = 384) {
  const off = document.createElement('canvas')
  off.width = size
  off.height = size
  const ctx = off.getContext('2d')
  const img = ctx.createImageData(size, size)
  const data = img.data
  for (let py = 0; py < size; py++) {
    const ny = (py / size) * 2 - 1
    for (let px = 0; px < size; px++) {
      const nx = (px / size) * 2 - 1
      // Tilted flattened ring around Jupiter
      const rx = nx * 0.92 + ny * 0.38
      const ry = (ny * 0.92 - nx * 0.38) * 3.1
      const r = Math.hypot(rx, ry)
      const band = Math.exp(-Math.pow((r - 0.62) / 0.22, 2))
      const wispy = 0.72 + 0.28 * Math.sin(Math.atan2(ry, rx) * 3.0 + r * 8.0)
      const alpha = band * wispy * 0.22 * (1 - Math.min(1, Math.max(0, (Math.hypot(nx, ny) - 0.78) / 0.22)))
      // Electric cyan -> violet -> warm ionized sulfur amber
      const hue = 0.5 + 0.5 * Math.sin(nx * 2.5 - ny * 1.8)
      const rr = hue > 0.6 ? 0.68 : 0.20 + hue * 0.55
      const gg = hue > 0.6 ? 0.42 : 0.72 - hue * 0.35
      const bb = hue > 0.6 ? 0.96 : 0.98
      const i = (py * size + px) * 4
      data[i] = Math.round(rr * 255)
      data[i + 1] = Math.round(gg * 255)
      data[i + 2] = Math.round(bb * 255)
      data[i + 3] = Math.round(Math.min(1, alpha) * 255)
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

function createBandPoints(gl, count, colors, sizeRange, baseZ, spanZ, seedBase) {
  const pos = new Float32Array(count * 3)
  const col = new Float32Array(count * 3)
  const size = new Float32Array(count)
  for (let i = 0; i < count; i++) {
    const s = seedBase + i * 37
    const r1 = seeded(s)
    const r2 = seeded(s + 1)
    const r3 = seeded(s + 2)
    const r4 = seeded(s + 3)
    const r5 = seeded(s + 4)
    const angle = r1 * Math.PI * 2
    const rad = 180 + Math.pow(r2, 0.7) * 680
    pos[i * 3] = Math.cos(angle) * rad
    pos[i * 3 + 1] = Math.sin(angle) * rad * 0.42 + (r3 - 0.5) * 180
    pos[i * 3 + 2] = -(baseZ + (r4 - 0.5) * spanZ)
    const c = colors[Math.floor(r5 * colors.length)]
    col[i * 3] = c[0]
    col[i * 3 + 1] = c[1]
    col[i * 3 + 2] = c[2]
    size[i] = sizeRange[0] + r3 * (sizeRange[1] - sizeRange[0])
  }
  const geo = new Geometry(gl, {
    position: { size: 3, data: pos },
    color: { size: 3, data: col },
    size: { size: 1, data: size },
  })
  const prog = new Program(gl, {
    vertex: BELT_VERTEX,
    fragment: BELT_FRAGMENT,
    uniforms: { uDpr: { value: 1 }, uTime: { value: 0 }, uOpacity: { value: 0 } },
    transparent: true,
    depthTest: false,
    depthWrite: false,
  })
  prog.setBlendFunc(gl.SRC_ALPHA, gl.ONE)
  return new Mesh(gl, { mode: gl.POINTS, frustumCulled: false, geometry: geo, program: prog })
}

const BURNING_TAIL_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform float uTime;
  uniform float uOpacity;

  void main() {
    // Realistic astronomical comet vapor tail: ultra-delicate silver-cyan ion stream
    // Head sits at vUv.x = 0.94, ghostly vapor feathers gently leftward to 0.0
    float along = clamp(vUv.x / 0.94, 0.0, 1.0);
    float distY = (vUv.y - 0.5) * 2.0;

    // Hair-thin bright ion filament + whisper-soft wide dust veil
    float ionSpread = 0.045 + (1.0 - along) * 0.14;
    float dustSpread = 0.09 + (1.0 - along) * 0.38;
    float wisp = 0.88 + 0.12 * sin(vUv.x * 18.0 - uTime * 3.5);
    float ionLine = exp(-pow(distY / ionSpread, 2.0)) * pow(along, 1.65) * 0.72;
    float dustVeil = exp(-pow((distY - 0.06 * (1.0 - along)) / dustSpread, 2.0)) * pow(along, 1.25) * 0.26 * wisp;

    // Tiny compact sunlit icy coma around nucleus (NOT a giant orange fireball!)
    vec2 hd = vec2((vUv.x - 0.92) * 8.5, distY * 2.6);
    float coma = exp(-dot(hd, hd) * 1.6) * 0.78;
    float core = exp(-dot(hd, hd) * 9.0) * 0.95;

    vec3 ionCol = vec3(0.56, 0.80, 1.0);
    vec3 dustCol = vec3(0.76, 0.80, 0.88);
    vec3 comaCol = vec3(0.90, 0.95, 1.0);

    vec3 col = ionCol * ionLine + dustCol * dustVeil + comaCol * (coma * 0.55 + core);
    float edgeY = smoothstep(0.0, 0.28, 1.0 - abs(distY));
    float edgeX = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.94, vUv.x);
    float alpha = clamp((ionLine + dustVeil + coma * 0.55 + core) * uOpacity * edgeY * edgeX, 0.0, 1.0);
    gl_FragColor = vec4(col, alpha);
  }
`

export function createSpaceZones(gl, quadGeo) {
  const propProg = new Program(gl, {
    vertex: PROP_VERTEX,
    fragment: PROP_FRAGMENT,
    uniforms: { uTime: { value: 0 }, uOpacity: { value: 1 }, uHeat: { value: 0 }, uTint: { value: [0.46, 0.44, 0.42] } },
    transparent: true,
    depthTest: true,
    depthWrite: true,
  })

  const burningTailProg = new Program(gl, {
    vertex: /* glsl */ `
      attribute vec3 position;
      attribute vec2 uv;
      uniform mat4 modelViewMatrix;
      uniform mat4 projectionMatrix;
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragment: BURNING_TAIL_FRAGMENT,
    uniforms: { uTime: { value: 0 }, uOpacity: { value: 0 } },
    transparent: true,
    depthTest: false,
    depthWrite: false,
  })
  burningTailProg.setBlendFunc(gl.SRC_ALPHA, gl.ONE)
  const burningTailMesh = new Mesh(gl, { geometry: quadGeo, program: burningTailProg, frustumCulled: false })

  // Diverse geological mesh library (0 KB textures, single shader program):
  //   0-4: 5 fractured/cratered asteroid silhouettes
  //   5-6: 2 impact Shatter Cones with radiating horsetail flutes (skfb.ly/6XotM)
  //   7:   1 sculpted iron-nickel meteorite with regmaglypt hollows (skfb.ly/6TYsG)
  const rockGeos = [
    buildRockGeometry(gl, 1.3, [1.08, 0.86, 0.96]),
    buildRockGeometry(gl, 4.7, [1.32, 0.72, 0.88]),
    buildRockGeometry(gl, 9.1, [0.92, 0.68, 1.24]),
    buildRockGeometry(gl, 13.7, [1.18, 1.02, 0.78]),
    buildRockGeometry(gl, 19.3, [0.84, 1.22, 0.86]),
    buildShatterConeGeometry(gl, 2.4),
    buildShatterConeGeometry(gl, 6.8),
    buildMeteoriteGeometry(gl, 3.1),
  ]
  const rockMeshes = rockGeos.map(
    (geo) => new Mesh(gl, { geometry: geo, program: propProg, frustumCulled: false }),
  )

  const hubbleGeo = buildHubbleGeometry(gl)
  const hubbleMesh = new Mesh(gl, { geometry: hubbleGeo, program: propProg, frustumCulled: false })

  const voyagerGeo = buildVoyagerGeometry(gl)
  const voyagerMesh = new Mesh(gl, { geometry: voyagerGeo, program: propProg, frustumCulled: false })

  const relaySatGeo = buildRelaySatGeometry(gl)
  const relaySatMesh = new Mesh(gl, { geometry: relaySatGeo, program: propProg, frustumCulled: false })

  // High-detail sculpted asteroid & meteor GLB packs (loaded async ONCE, recentered & unit-normalized to radius 1.0):
  // - rocky: 10 unique asteroids (SebastianSosnowski, CC BY 4.0, 1.48 MB)
  // - metallic: 10 unique iron-nickel asteroids (SebastianSosnowski, CC BY 4.0, 1.74 MB)
  // - meteorite: cratered specimen (laboratorija, CC BY-NC-SA 4.0, 0.90 MB)
  // - meteor: hero meteor/comet nucleus (Maxim Mavrichev, CC BY 4.0, 0.97 MB)
  // (Raw shatter_cone.glb is 682k tris / 21 MB, so shatter cones variants 5 & 6 stay on our crisp low-poly geometry.)
  let disposedZones = false
  const makeRockProg = (metalBoost = 0) =>
    new Program(gl, {
      vertex: /* glsl */ `
        attribute vec3 position;
        attribute vec3 normal;
        attribute vec2 uv;
        uniform mat4 modelViewMatrix;
        uniform mat4 projectionMatrix;
        uniform mat3 normalMatrix;
        varying vec3 vNormal;
        varying vec2 vUv;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragment: /* glsl */ `
        precision highp float;
        varying vec3 vNormal;
        varying vec2 vUv;
        uniform sampler2D uBaseMap;
        uniform vec3 uTint;
        uniform float uOpacity;
        void main() {
          vec3 base = texture2D(uBaseMap, vUv).rgb;
          base = mix(base, base * uTint * 1.9, 0.35);
          vec3 n = normalize(vNormal);
          vec3 sun = normalize(vec3(0.68, 0.42, 0.55));
          vec3 halfV = normalize(sun + vec3(0.0, 0.0, 1.0));
          float diff = max(0.0, dot(n, sun));
          float spec = pow(max(0.0, dot(n, halfV)), 26.0) * ${metalBoost.toFixed(2)};
          float rim = pow(1.0 - max(0.0, n.z), 2.8) * 0.28;
          vec3 col = base * (0.28 + diff * 1.18) + vec3(0.75, 0.85, 0.98) * spec + vec3(0.45, 0.68, 0.96) * rim;
          gl_FragColor = vec4(col, uOpacity);
        }
      `,
      uniforms: {
        uBaseMap: { value: null },
        uTint: { value: [0.55, 0.55, 0.58] },
        uOpacity: { value: 0 },
      },
      transparent: true,
      depthTest: true,
      depthWrite: true,
    })

  const glbPacks = {
    rocky: { meshes: [], prog: makeRockProg(0.06), asset: null },
    metallic: { meshes: [], prog: makeRockProg(0.36), asset: null },
    meteorite: { meshes: [], prog: makeRockProg(0.28), asset: null },
    meteor: { meshes: [], prog: makeRockProg(0.14), asset: null },
  }

  function normalizeAndBuildPack(url, pack) {
    loadGlb(gl, url)
      .then((asset) => {
        if (disposedZones || !asset.primitives.length) return
        pack.asset = asset
        pack.prog.uniforms.uBaseMap.value = asset.textures[0]
        pack.meshes = asset.primitives.map((prim) => {
          const posAttr = prim.geometry.attributes.position
          if (posAttr?.data?.length) {
            const d = posAttr.data
            let minX = 1e9, minY = 1e9, minZ = 1e9
            let maxX = -1e9, maxY = -1e9, maxZ = -1e9
            for (let i = 0; i < d.length; i += 3) {
              const x = d[i], y = d[i + 1], z = d[i + 2]
              if (x < minX) minX = x; if (x > maxX) maxX = x
              if (y < minY) minY = y; if (y > maxY) maxY = y
              if (z < minZ) minZ = z; if (z > maxZ) maxZ = z
            }
            const cx = (minX + maxX) * 0.5, cy = (minY + maxY) * 0.5, cz = (minZ + maxZ) * 0.5
            const invR = 1 / Math.max(0.001, Math.max(maxX - minX, maxY - minY, maxZ - minZ) * 0.5)
            for (let i = 0; i < d.length; i += 3) {
              d[i] = (d[i] - cx) * invR
              d[i + 1] = (d[i + 1] - cy) * invR
              d[i + 2] = (d[i + 2] - cz) * invR
            }
            posAttr.needsUpdate = true
          }
          return new Mesh(gl, { geometry: prim.geometry, program: pack.prog, frustumCulled: false })
        })
      })
      .catch(() => {})
  }

  normalizeAndBuildPack('/models/asteroids-rocky.glb', glbPacks.rocky)
  normalizeAndBuildPack('/models/asteroids-metallic.glb', glbPacks.metallic)
  normalizeAndBuildPack('/models/meteorite.glb', glbPacks.meteorite)
  normalizeAndBuildPack('/models/meteor.glb', glbPacks.meteor)

  // High-detail Hubble Space Telescope GLB (Khaled Abdullah, CC BY 4.0 — merged into 2 draw calls!)
  let hubbleGlb = null
  const hubbleGlbProgs = []
  const makeSpacecraftTexProg = (tex) => {
    const p = new Program(gl, {
      vertex: /* glsl */ `
        attribute vec3 position;
        attribute vec3 normal;
        attribute vec2 uv;
        uniform mat4 modelViewMatrix;
        uniform mat4 projectionMatrix;
        uniform mat3 normalMatrix;
        varying vec3 vNormal;
        varying vec2 vUv;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragment: /* glsl */ `
        precision highp float;
        varying vec3 vNormal;
        varying vec2 vUv;
        uniform sampler2D uBaseMap;
        uniform float uOpacity;
        void main() {
          vec3 base = texture2D(uBaseMap, vUv).rgb;
          vec3 n = normalize(vNormal);
          vec3 sun = normalize(vec3(0.68, 0.45, 0.58));
          vec3 halfV = normalize(sun + vec3(0.0, 0.0, 1.0));
          float diff = max(0.0, dot(n, sun));
          float spec = pow(max(0.0, dot(n, halfV)), 28.0) * 0.42;
          float rim = pow(1.0 - max(0.0, n.z), 2.8) * 0.34;
          vec3 col = base * (0.58 + diff * 1.12) + vec3(0.84, 0.91, 1.0) * spec + vec3(0.42, 0.72, 1.0) * rim;
          gl_FragColor = vec4(col, uOpacity);
        }
      `,
      uniforms: { uBaseMap: { value: tex }, uOpacity: { value: 0 } },
      transparent: true,
      depthTest: true,
      depthWrite: true,
      cullFace: false,
    })
    hubbleGlbProgs.push(p)
    return p
  }
  loadGlb(gl, '/models/hubble.glb')
    .then((asset) => {
      if (disposedZones || !asset.primitives.length) return
      const meshes = asset.primitives.map((prim) => {
        const tex = asset.textures[prim.baseColorTexIdx ?? 0] || asset.textures[0]
        const p = makeSpacecraftTexProg(tex)
        return new Mesh(gl, { geometry: prim.geometry, program: p, frustumCulled: false })
      })
      hubbleGlb = { meshes, asset }
    })
    .catch(() => {})

  // High-detail Voyager 1 GLB (Almaz, CC BY 4.0 — merged into 1 single draw call with per-vertex metallic colors!)
  let voyagerGlb = null
  const voyagerGlbProg = new Program(gl, {
    vertex: /* glsl */ `
      attribute vec3 position;
      attribute vec3 normal;
      attribute vec4 color;
      uniform mat4 modelViewMatrix;
      uniform mat4 projectionMatrix;
      uniform mat3 normalMatrix;
      varying vec3 vNormal;
      varying vec4 vCol;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        vCol = color;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragment: /* glsl */ `
      precision highp float;
      varying vec3 vNormal;
      varying vec4 vCol;
      uniform float uOpacity;
      void main() {
        vec3 base = max(vCol.rgb, vec3(0.06));
        float metal = vCol.a;
        vec3 n = normalize(vNormal);
        vec3 sun = normalize(vec3(0.65, 0.42, 0.62));
        vec3 halfV = normalize(sun + vec3(0.0, 0.0, 1.0));
        float diff = max(0.0, dot(n, sun));
        float spec = pow(max(0.0, dot(n, halfV)), 26.0) * (0.25 + metal * 0.55);
        float rim = pow(1.0 - max(0.0, n.z), 2.8) * 0.36;
        vec3 col = base * (0.68 + diff * 1.15) + mix(vec3(0.9, 0.94, 1.0), base * 1.5, metal) * spec + vec3(0.45, 0.72, 1.0) * rim;
        gl_FragColor = vec4(col, uOpacity);
      }
    `,
    uniforms: { uOpacity: { value: 0 } },
    transparent: true,
    depthTest: true,
    depthWrite: true,
    cullFace: false,
  })
  loadGlb(gl, '/models/voyager.glb')
    .then((asset) => {
      if (disposedZones || !asset.primitives.length) return
      const mesh = new Mesh(gl, { geometry: asset.primitives[0].geometry, program: voyagerGlbProg, frustumCulled: false })
      voyagerGlb = { mesh, asset }
    })
    .catch(() => {})

  // Dedicated moody deep-space shader for Mars Relay Satellite:
  // Desaturates harsh bright blue/gold into dark anodized slate, muted midnight silicon & weathered bronze,
  // lit with Mars's sunlit warm amber bounce so it belongs physically inside Mars's orbit.
  const relayGlbProgs = []
  const makeRelaySatProg = (tex) => {
    const p = new Program(gl, {
      vertex: /* glsl */ `
        attribute vec3 position;
        attribute vec3 normal;
        attribute vec2 uv;
        uniform mat4 modelViewMatrix;
        uniform mat4 projectionMatrix;
        uniform mat3 normalMatrix;
        varying vec3 vNormal;
        varying vec2 vUv;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragment: /* glsl */ `
        precision highp float;
        varying vec3 vNormal;
        varying vec2 vUv;
        uniform sampler2D uBaseMap;
        uniform float uOpacity;
        void main() {
          vec3 raw = texture2D(uBaseMap, vUv).rgb;
          float luma = dot(raw, vec3(0.299, 0.587, 0.114));
          // Deepen & desaturate bright toy blue/yellow into dark stealth aerospace tones
          vec3 base = mix(vec3(luma), raw, 0.36);
          base = pow(max(base, vec3(0.0)), vec3(1.28)) * 0.72;
          // Shift any cold blue tint softly toward slate-bronze harmony with Mars
          base = mix(base, base * vec3(0.95, 0.88, 0.84), 0.35);

          vec3 n = normalize(vNormal);
          // Match Mars's sunlit upper-left/front key direction & dark shadow side
          vec3 sun = normalize(vec3(-0.62, 0.42, 0.66));
          vec3 marsBounce = normalize(vec3(0.35, -0.55, -0.25));
          vec3 halfV = normalize(sun + vec3(0.0, 0.0, 1.0));
          float diff = max(0.0, dot(n, sun));
          float bounce = max(0.0, dot(n, marsBounce));
          float spec = pow(max(0.0, dot(n, halfV)), 32.0) * 0.34;
          float rim = pow(1.0 - max(0.0, n.z), 3.0) * 0.36;

          vec3 keyCol = vec3(1.0, 0.90, 0.80);
          vec3 marsCol = vec3(0.96, 0.46, 0.26);
          vec3 col = base * (0.14 + diff * keyCol * 1.15 + bounce * marsCol * 0.42)
            + keyCol * spec
            + marsCol * rim * 0.78;
          gl_FragColor = vec4(col, uOpacity);
        }
      `,
      uniforms: { uBaseMap: { value: tex }, uOpacity: { value: 0 } },
      transparent: true,
      depthTest: true,
      depthWrite: true,
      cullFace: false,
    })
    relayGlbProgs.push(p)
    return p
  }

  // High-detail Mars Relay Satellite GLB ("Space Satellite" by assetfactory, Sketchfab Standard — 0.37 MB, 2 draw calls!)
  let relaySatGlb = null
  loadGlb(gl, '/models/relay-sat.glb')
    .then((asset) => {
      if (disposedZones || !asset.primitives.length) return
      const meshes = asset.primitives.map((prim) => {
        const tex = asset.textures[prim.baseColorTexIdx ?? 0] || asset.textures[0]
        const p = makeRelaySatProg(tex)
        return new Mesh(gl, { geometry: prim.geometry, program: p, frustumCulled: false })
      })
      relaySatGlb = { meshes, asset }
    })
    .catch(() => {})

  // Pre-baked Io plasma torus glow placed right around / after Jupiter (slot 3 -> 4)
  const plasmaTex = bakePlasmaTorusTexture(gl)
  const plasmaProg = new Program(gl, {
    vertex: /* glsl */ `
      attribute vec3 position;
      attribute vec2 uv;
      uniform mat4 modelViewMatrix;
      uniform mat4 projectionMatrix;
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragment: /* glsl */ `
      precision highp float;
      uniform sampler2D uMap;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() { vec4 c = texture2D(uMap, vUv); gl_FragColor = vec4(c.rgb, c.a * uOpacity); }
    `,
    uniforms: { uMap: { value: plasmaTex }, uOpacity: { value: 0 } },
    transparent: true,
    depthTest: false,
    depthWrite: false,
  })
  plasmaProg.setBlendFunc(gl.SRC_ALPHA, gl.ONE)
  const plasmaMesh = new Mesh(gl, { geometry: quadGeo, program: plasmaProg, frustumCulled: false })

  // Anchor every scientifically placed prop dynamically to its planet's current slot in `worlds`
  const planetIndex = (name) => {
    const i = worlds.findIndex((w) => w.planet.toLowerCase() === name.toLowerCase())
    return i >= 0 ? i : 0
  }
  const earthIdx = planetIndex('Earth')
  const moonIdx = planetIndex('Moon')
  const marsIdx = planetIndex('Mars')
  const jupiterIdx = planetIndex('Jupiter')
  const neptuneIdx = planetIndex('Neptune')

  const earthZ = earthIdx * WORLD_SPACING
  const moonZ = moonIdx * WORLD_SPACING
  const marsZ = marsIdx * WORLD_SPACING
  const jupiterZ = jupiterIdx * WORLD_SPACING
  const neptuneZ = neptuneIdx * WORLD_SPACING
  const ionZ = jupiterZ + 1000
  const plasmaZ = jupiterZ + 650
  const kuiperZ = neptuneZ + 1200

  const earthOnLeft = earthIdx % 2 === 1

  // Zone particle bands (single draw call each, distance-culled outside their zone)
  // 1) Jupiter Io plasma ions & colorful energetic dust (after Jupiter)
  const ionBand = createBandPoints(
    gl,
    150,
    [
      [0.22, 0.85, 1.0], // electric cyan
      [0.68, 0.45, 1.0], // ultraviolet
      [0.98, 0.72, 0.25], // sulfur amber
      [0.95, 0.42, 0.74], // ionized magenta
    ],
    [2.0, 5.4],
    ionZ,
    2400,
    401,
  )
  // 2) Kuiper Belt cold icy specks (beyond Neptune)
  const kuiperBand = createBandPoints(
    gl,
    120,
    [
      [0.72, 0.90, 1.0],
      [0.52, 0.78, 0.98],
      [0.92, 0.97, 1.0],
    ],
    [1.6, 3.8],
    kuiperZ,
    2400,
    907,
  )

  // Moon micrometeoroid debris (near Moon) — lunar regolith + 1 iron meteorite
  const moonRocks = Array.from({ length: 7 }, (_, i) => ({
    x: (seeded(21 + i * 7) - 0.5) * 920 + (i % 2 ? 200 : -200),
    y: (seeded(22 + i * 7) - 0.5) * 440,
    z: (moonZ - 720 + i * 210 + LOOP_LENGTH) % LOOP_LENGTH,
    scale: i === 2 ? 10 : 6 + seeded(23 + i * 7) * 9,
    spinX: 0.08 + seeded(24 + i * 7) * 0.14,
    spinY: 0.10 + seeded(25 + i * 7) * 0.18,
    phase: seeded(26 + i * 7) * 6.28,
    variant: i === 2 ? 7 : i % 5,
    heat: 0,
    tint: i % 3 === 0 ? [0.56, 0.57, 0.60] : i % 2 === 0 ? [0.45, 0.46, 0.49] : [0.34, 0.35, 0.38],
  }))

  // Mars orbital rocks (near Mars) — balanced curated mix:
  //   3 radiating Shatter Cones (impact geology), 2 iron-nickel meteorites,
  //   only 2 dark basalt boulders (just 1 with subtle irregular magma fissure).
  const marsRocks = [
    { x: -250, y: 120, z: marsZ - 280, scale: 17, spinX: 0.08, spinY: 0.11, phase: 0.7, variant: 5, heat: 0, tint: [0.56, 0.40, 0.31] }, // Hero Shatter Cone (ochre sandstone)
    { x: -85, y: -150, z: marsZ - 80, scale: 15, spinX: 0.07, spinY: 0.09, phase: 2.3, variant: 6, heat: 0, tint: [0.48, 0.43, 0.39] }, // Shatter Cone (warm grey-tan)
    { x: 295, y: 145, z: marsZ - 420, scale: 12, spinX: 0.10, spinY: 0.14, phase: 4.1, variant: 7, heat: 0, tint: [0.34, 0.36, 0.40] }, // Iron-nickel meteorite
    { x: -340, y: -45, z: marsZ + 240, scale: 11, spinX: 0.09, spinY: 0.12, phase: 1.5, variant: 5, heat: 0, tint: [0.52, 0.34, 0.25] }, // Shatter Cone (rusty)
    { x: 180, y: -175, z: marsZ + 380, scale: 12, spinX: 0.07, spinY: 0.10, phase: 5.0, variant: 1, heat: 0.95, tint: [0.18, 0.14, 0.13] }, // Single subtle volcanic basalt rock
    { x: 320, y: -25, z: marsZ - 120, scale: 9, spinX: 0.08, spinY: 0.12, phase: 3.2, variant: 7, heat: 0, tint: [0.34, 0.36, 0.40] }, // Smaller iron meteorite
  ]

  // Main Asteroid Belt rocks (approaching Jupiter)
  const beltRocks = Array.from({ length: 24 }, (_, i) => ({
    x: (seeded(101 + i * 11) - 0.5) * 1240,
    y: (seeded(102 + i * 11) - 0.5) * 480,
    z: (jupiterZ - 1850 + seeded(103 + i * 11) * 1850 + LOOP_LENGTH) % LOOP_LENGTH,
    scale: 7 + seeded(104 + i * 11) * 18,
    spinX: 0.05 + seeded(105 + i * 11) * 0.18,
    spinY: 0.07 + seeded(106 + i * 11) * 0.20,
    phase: seeded(107 + i * 11) * 6.28,
    variant: i === 4 || i === 15 ? 5 : i === 9 ? 6 : i === 6 || i === 18 ? 7 : i % 5,
    heat: 0,
    tint:
      i % 4 === 0
        ? [0.48, 0.41, 0.36] // muted S-type stony asteroid
        : i % 4 === 1
          ? [0.38, 0.40, 0.44] // M-type iron-nickel slate
          : [0.28, 0.27, 0.26], // C-type dark carbonaceous
  }))

  // Sparse deep-space drifting boulders scattered throughout the entire loop (Saturn, Neptune, gaps)
  const deepRocks = Array.from({ length: 14 }, (_, i) => ({
    x: (seeded(601 + i * 17) - 0.5) * 1280,
    y: (seeded(602 + i * 17) - 0.5) * 540,
    z: (seeded(603 + i * 17) * LOOP_LENGTH),
    scale: 5 + seeded(604 + i * 17) * 9,
    spinX: 0.04 + seeded(605 + i * 17) * 0.11,
    spinY: 0.06 + seeded(606 + i * 17) * 0.14,
    phase: seeded(607 + i * 17) * 6.28,
    variant: i === 3 ? 7 : i === 8 ? 5 : (i + 1) % 5,
    heat: 0,
    tint: i % 2 === 0 ? [0.34, 0.36, 0.40] : [0.26, 0.25, 0.27],
  }))

  // Curated iron-nickel meteorites spread evenly across EVERY planet corridor (not just Mars!)
  const distributedMeteorites = [
    { x: -245, y: 110, z: 1180, scale: 12, spinX: 0.07, spinY: 0.11, phase: 0.9, variant: 7, heat: 0, tint: [0.38, 0.40, 0.44] }, // Earth -> Moon
    { x: 265, y: -115, z: 7680, scale: 14, spinX: 0.06, spinY: 0.10, phase: 2.1, variant: 7, heat: 0, tint: [0.40, 0.42, 0.46] }, // Past Jupiter
    { x: -280, y: 95, z: 8780, scale: 11, spinX: 0.08, spinY: 0.12, phase: 3.4, variant: 7, heat: 0, tint: [0.36, 0.38, 0.42] }, // Jupiter -> Saturn
    { x: 290, y: 125, z: 10450, scale: 13, spinX: 0.06, spinY: 0.09, phase: 1.7, variant: 7, heat: 0, tint: [0.42, 0.44, 0.48] }, // Past Saturn
    { x: -230, y: -120, z: 11520, scale: 11, spinX: 0.07, spinY: 0.11, phase: 4.5, variant: 7, heat: 0, tint: [0.36, 0.40, 0.46] }, // Saturn -> Neptune
    { x: 250, y: 65, z: 12780, scale: 12, spinX: 0.05, spinY: 0.09, phase: 5.2, variant: 7, heat: 0, tint: [0.38, 0.44, 0.52] }, // Beyond Neptune / Kuiper approach
  ]

  const allRocks = [...moonRocks, ...marsRocks, ...beltRocks, ...deepRocks, ...distributedMeteorites]

  // 2 subtle photorealistic drifting icy comets (thin silver-cyan vapor tail, NOT orange cartoon fire)
  const driftingComets = [
    { period: 17.5, offset: 2.0, startX: -820, startY: 320, endX: 860, endY: -220, depth: 1520, scale: 6.5, spinX: 0.9, spinY: 1.2, variant: 0 },
    { period: 24.0, offset: 11.5, startX: 820, startY: 250, endX: -860, endY: -260, depth: 1760, scale: 5.5, spinX: -1.1, spinY: 0.85, variant: 2 },
  ]

  const pathCam = { x: 0, y: 0, z: 0 }
  const pathObj = { x: 0, y: 0, z: 0 }

  function draw(camera, flight, time, dpr, camAim, camState) {
    // Skip all extra zone props when landed or deep in docking transition.
    if (flight.zoom > 0.32 || flight.phase === 'LANDED') return
    const diveFade = 1 - smooth(flight.zoom, 0, 0.3)
    const camZ = flight.z
    const basis = camState?.basis || { rX: 1, rY: 0, rZ: 0, uX: 0, uY: 1, uZ: 0, fX: 0, fY: 0, fZ: -1 }
    const { rX, rY, rZ, uX, uY, uZ, fX, fY, fZ } = basis
    const flow = camState?.flow ?? 0
    const skyZ = camState?.skyZ ?? camZ
    sampleCameraPath(skyZ, pathCam)
    const cx = camera.position.x
    const cy = camera.position.y
    const cz = camera.position.z
    const placeInView = (mesh, ox, oy, depth) => {
      mesh.position.set(
        cx + fX * depth + rX * ox + uX * oy,
        cy + fY * depth + rY * ox + uY * oy,
        cz + fZ * depth + rZ * ox + uZ * oy,
      )
    }

    propProg.uniforms.uTime.value = time
    propProg.uniforms.uHeat.value = 0

    // 1. Tumbling rocks (Moon meteoroids & Main Asteroid Belt), anchored along the curved spline
    for (let i = 0; i < allRocks.length; i++) {
      const r = allRocks[i]
      const dz = wrappedDelta(r.z, camZ)
      if (dz < 140 || dz > 2200) continue
      const fade = smooth(dz, 140, 320) * (1 - smooth(dz, 1650, 2200)) * diveFade
      if (fade <= 0.01) continue
      sampleCameraPath(skyZ + dz, pathObj)
      const ox = (pathObj.x - pathCam.x) * 0.72 * flow + r.x + Math.sin(time * 0.16 + r.phase) * 16
      const oy = (pathObj.y - pathCam.y) * 0.72 * flow + r.y + Math.cos(time * 0.13 + r.phase) * 12
      // Route every rock/meteor to its matching high-detail WebP GLB pack (keeping fast procedural Shatter Cones for 5 & 6)
      let usePack = null
      let useMesh = null
      if (r.variant === 7) {
        if (i % 2 === 0 && glbPacks.meteorite.meshes.length) {
          usePack = glbPacks.meteorite
          useMesh = glbPacks.meteorite.meshes[0]
        } else if (glbPacks.metallic.meshes.length) {
          usePack = glbPacks.metallic
          useMesh = glbPacks.metallic.meshes[i % glbPacks.metallic.meshes.length]
        }
      } else if (r.variant < 5 && glbPacks.rocky.meshes.length) {
        usePack = glbPacks.rocky
        useMesh = glbPacks.rocky.meshes[i % glbPacks.rocky.meshes.length]
      }
      if (usePack && useMesh) {
        placeInView(useMesh, ox, oy, dz)
        useMesh.rotation.set(time * r.spinX + r.phase, time * r.spinY + r.phase, r.phase * 0.5)
        useMesh.scale.set(r.scale * 1.48, r.scale * 1.32, r.scale * 1.38)
        usePack.prog.uniforms.uOpacity.value = fade
        usePack.prog.uniforms.uTint.value = r.tint
        gl.renderer.render({ scene: useMesh, camera, clear: false })
      } else {
        const mesh = rockMeshes[r.variant]
        placeInView(mesh, ox, oy, dz)
        mesh.rotation.set(time * r.spinX + r.phase, time * r.spinY + r.phase, r.phase * 0.5)
        mesh.scale.set(r.scale * 1.15, r.scale * 0.88, r.scale)
        propProg.uniforms.uOpacity.value = fade
        propProg.uniforms.uHeat.value = r.heat || 0
        propProg.uniforms.uTint.value = r.tint
        gl.renderer.render({ scene: mesh, camera, clear: false })
      }
    }
    propProg.uniforms.uHeat.value = 0

    // 2. Hubble Space Telescope in Low Earth Orbit (anchored dynamically to Earth's slot)
    const hubbleDz = wrappedDelta(earthZ + 280, camZ)
    if (hubbleDz > 120 && hubbleDz < 2300) {
      const fade = smooth(hubbleDz, 120, 300) * (1 - smooth(hubbleDz, 1700, 2300)) * diveFade
      if (fade > 0.01) {
        sampleCameraPath(skyZ + hubbleDz, pathObj)
        const hBaseX = earthOnLeft ? -8 : 8
        const hx = (pathObj.x - pathCam.x) * 0.35 * flow + hBaseX - camAim.x * 0.55 + Math.sin(time * 0.25) * 6
        const hy = (pathObj.y - pathCam.y) * 0.35 * flow + 72 - camAim.y * 0.35 + Math.cos(time * 0.22) * 5
        if (hubbleGlb) {
          for (const hm of hubbleGlb.meshes) {
            placeInView(hm, hx, hy, hubbleDz)
            hm.rotation.set(0.28 + Math.sin(time * 0.14) * 0.08, -0.58 + time * 0.06, -0.22)
            hm.scale.set(42, 42, 42)
            hm.program.uniforms.uOpacity.value = fade
            gl.renderer.render({ scene: hm, camera, clear: false })
          }
        } else {
          placeInView(hubbleMesh, hx, hy, hubbleDz)
          hubbleMesh.rotation.set(0.28 + Math.sin(time * 0.14) * 0.08, -0.58 + time * 0.06, -0.22)
          hubbleMesh.scale.set(14, 14, 14)
          propProg.uniforms.uOpacity.value = fade
          gl.renderer.render({ scene: hubbleMesh, camera, clear: false })
        }
      }
    }

    // (Mars Relay Satellite is rendered in true front/back depth order around Mars's real sphere via `drawMarsRelay()`.)

    // 3. Voyager 1 hero scale right in the open black sky between 06 Neptune and "JOIN THE FLIGHT."
    const voyagerDz = wrappedDelta(neptuneZ + 360, camZ)
    if (voyagerDz > 120 && voyagerDz < 2400) {
      const fade = smooth(voyagerDz, 120, 260) * (1 - smooth(voyagerDz, 1850, 2400)) * diveFade
      if (fade > 0.01) {
        sampleCameraPath(skyZ + voyagerDz, pathObj)
        const vx = (pathObj.x - pathCam.x) * 0.10 * flow + 52 - camAim.x * 0.30 + Math.sin(time * 0.18) * 6
        const vy = (pathObj.y - pathCam.y) * 0.10 * flow + 18 - camAim.y * 0.22 + Math.cos(time * 0.15) * 5
        if (voyagerGlb) {
          placeInView(voyagerGlb.mesh, vx, vy, voyagerDz)
          voyagerGlb.mesh.rotation.set(0.42 + Math.sin(time * 0.11) * 0.05, -0.68 + time * 0.045, 0.22)
          voyagerGlb.mesh.scale.set(340, 340, 340)
          voyagerGlbProg.uniforms.uOpacity.value = fade
          gl.renderer.render({ scene: voyagerGlb.mesh, camera, clear: false })
        } else {
          placeInView(voyagerMesh, vx, vy, voyagerDz)
          voyagerMesh.rotation.set(0.24 + Math.sin(time * 0.11) * 0.06, 0.52 + time * 0.045, 0.16)
          voyagerMesh.scale.set(12.5, 12.5, 12.5)
          propProg.uniforms.uOpacity.value = fade
          gl.renderer.render({ scene: voyagerMesh, camera, clear: false })
        }
      }
    }

    // 4. Jupiter Io Plasma Torus glow (anchored dynamically to Jupiter's slot)
    const plasmaDz = wrappedDelta(plasmaZ, camZ)
    if (plasmaDz > 180 && plasmaDz < 3000) {
      const fade = smooth(plasmaDz, 180, 750) * (1 - smooth(plasmaDz, 2000, 3000)) * diveFade
      if (fade > 0.01) {
        sampleCameraPath(skyZ + plasmaDz, pathObj)
        placeInView(
          plasmaMesh,
          (pathObj.x - pathCam.x) * 0.4 * flow - camAim.x * 0.4,
          (pathObj.y - pathCam.y) * 0.4 * flow + 20 - camAim.y * 0.3,
          plasmaDz,
        )
        plasmaMesh.quaternion.copy(camera.quaternion).rotateZ(time * 0.025)
        plasmaMesh.scale.set(1150, 950, 1)
        plasmaProg.uniforms.uOpacity.value = fade
        gl.renderer.render({ scene: plasmaMesh, camera, clear: false })
      }
    }

    // 5. Ionized colorful particles (after Jupiter) & cold icy Kuiper specks (after Neptune)
    const ionCenterDz = wrappedDelta(ionZ, camZ)
    if (Math.abs(ionCenterDz) < 2800) {
      const ionFade = (1 - smooth(Math.abs(ionCenterDz), 1400, 2800)) * diveFade
      if (ionFade > 0.01) {
        sampleCameraPath(skyZ + ionCenterDz, pathObj)
        ionBand.program.uniforms.uDpr.value = dpr
        ionBand.program.uniforms.uTime.value = time
        ionBand.program.uniforms.uOpacity.value = ionFade * 0.85
        ionBand.position.set(pathObj.x * 0.65 * flow, pathObj.y * 0.65 * flow, cz + ionZ - ionCenterDz)
        gl.renderer.render({ scene: ionBand, camera, clear: false })
      }
    }

    const kuiperCenterDz = wrappedDelta(kuiperZ, camZ)
    if (Math.abs(kuiperCenterDz) < 2800) {
      const kuiperFade = (1 - smooth(Math.abs(kuiperCenterDz), 1400, 2800)) * diveFade
      if (kuiperFade > 0.01) {
        sampleCameraPath(skyZ + kuiperCenterDz, pathObj)
        kuiperBand.program.uniforms.uDpr.value = dpr
        kuiperBand.program.uniforms.uTime.value = time
        kuiperBand.program.uniforms.uOpacity.value = kuiperFade * 0.72
        kuiperBand.position.set(pathObj.x * 0.65 * flow, pathObj.y * 0.65 * flow, cz + kuiperZ - kuiperCenterDz)
        gl.renderer.render({ scene: kuiperBand, camera, clear: false })
      }
    }
    // 6. Subtle photorealistic icy comets gliding across deep space (thin vapor tail)
    if (!flight.reduced) {
      burningTailProg.uniforms.uTime.value = time
      for (let i = 0; i < driftingComets.length; i++) {
        const b = driftingComets[i]
        const cycle = (time + b.offset) % b.period
        const flightDuration = 5.4
        if (cycle > flightDuration) continue
        const p = cycle / flightDuration
        const fade = smooth(p, 0, 0.18) * (1 - smooth(p, 0.78, 1.0)) * diveFade
        if (fade <= 0.01) continue

        const lx = b.startX + (b.endX - b.startX) * p - camAim.x * 0.35
        const ly = b.startY + (b.endY - b.startY) * p - camAim.y * 0.25
        const vx = b.endX - b.startX
        const vy = b.endY - b.startY
        const ang = Math.atan2(vy, vx)
        const dirLen = Math.hypot(vx, vy) || 1
        const ux = vx / dirLen
        const uy = vy / dirLen

        // Delicate silver-cyan dust/ion vapor tail trailing cleanly from nucleus
        const tailLen = b.scale * 26
        const tailOff = tailLen * 0.42
        placeInView(burningTailMesh, lx - ux * tailOff, ly - uy * tailOff, b.depth + 6)
        burningTailMesh.quaternion.copy(camera.quaternion).rotateZ(ang)
        burningTailMesh.scale.set(tailLen * 0.5, b.scale * 1.9, 1)
        burningTailProg.uniforms.uOpacity.value = fade * 0.72
        gl.renderer.render({ scene: burningTailMesh, camera, clear: false })

        // High-detail cratered meteor.glb nucleus (falls back to procedural rock while loading)
        if (glbPacks.meteor.meshes.length) {
          const mMesh = glbPacks.meteor.meshes[0]
          placeInView(mMesh, lx, ly, b.depth)
          mMesh.rotation.set(time * b.spinX + i, time * b.spinY + i * 1.4, time * 0.6)
          mMesh.scale.set(b.scale * 1.65, b.scale * 1.45, b.scale * 1.5)
          glbPacks.meteor.prog.uniforms.uOpacity.value = fade
          glbPacks.meteor.prog.uniforms.uTint.value = [0.68, 0.78, 0.90]
          gl.renderer.render({ scene: mMesh, camera, clear: false })
        } else {
          const mesh = rockMeshes[b.variant]
          placeInView(mesh, lx, ly, b.depth)
          mesh.rotation.set(time * b.spinX + i, time * b.spinY + i * 1.4, time * 0.6)
          mesh.scale.set(b.scale * 1.1, b.scale * 0.88, b.scale)
          propProg.uniforms.uOpacity.value = fade
          propProg.uniforms.uHeat.value = 0
          propProg.uniforms.uTint.value = [0.58, 0.64, 0.74]
          gl.renderer.render({ scene: mesh, camera, clear: false })
        }
      }
    }
  }

  // True 3D Keplerian orbit locked to Mars's EXACT rendered screen center & radius.
  // Called with layer='back' right before Mars renders (so Mars masks the satellite cleanly on the far arc!)
  // and layer='front' right after Mars renders (so it glides smoothly across Mars's sunlit face!).
  function drawMarsRelay(camera, flight, placement, width, height, time, camState, layer) {
    if (flight.zoom > 0.28 || flight.phase === 'LANDED') return
    if (!placement || placement.opacity < 0.02 || placement.radius < 24) return
    const orbAng = time * 0.36
    const depthBias = Math.sin(orbAng) // >= 0 near (in front of Mars), < 0 far (behind Mars)
    if (layer === 'front' && depthBias < 0) return
    if (layer === 'back' && depthBias >= 0) return

    const diveFade = 1 - smooth(flight.zoom, 0, 0.26)
    const fade = placement.opacity * diveFade * smooth(placement.radius, 24, 58)
    if (fade <= 0.01) return

    const tanHalfFov = Math.tan((50 * Math.PI) / 360)
    const aspect = width / Math.max(1, height)
    const depth = 380
    const halfH = depth * tanHalfFov
    const halfW = halfH * aspect

    // Exact view-space center and radius matching Mars's rendered sphere pixel-for-pixel
    const marsViewX = placement.cx * halfW
    const marsViewY = placement.cy * halfH
    const marsR = (placement.radius / Math.max(1, height * 0.5)) * halfH

    // Graceful tilted elliptical orbit hugging Mars (rx = 1.48R, ry = 0.28R, tilt = -14 deg)
    const tilt = -0.24
    const ct = Math.cos(tilt)
    const st = Math.sin(tilt)
    const ex = Math.cos(orbAng) * marsR * 1.48
    const ey = Math.sin(orbAng) * marsR * 0.28
    const ox = marsViewX + ex * ct - ey * st
    const oy = marsViewY + ex * st + ey * ct
    const oz = depth - depthBias * marsR * 0.38

    const basis = camState?.basis || { rX: 1, rY: 0, rZ: 0, uX: 0, uY: 1, uZ: 0, fX: 0, fY: 0, fZ: -1 }
    const cx = camera.position.x
    const cy = camera.position.y
    const cz = camera.position.z
    const wx = cx + basis.fX * oz + basis.rX * ox + basis.uX * oy
    const wy = cy + basis.fY * oz + basis.rY * ox + basis.uY * oy
    const wz = cz + basis.fZ * oz + basis.rZ * ox + basis.uZ * oy

    // Subtle perspective scale + sleek spacecraft proportion relative to Mars (~0.24 R ≈ half previous size)
    const depthScale = 1 + depthBias * 0.16
    const glbScale = Math.max(8, marsR * 0.24) * depthScale
    const procScale = Math.max(2.4, marsR * 0.052) * depthScale

    // Clear depth only so self-occlusion on the satellite works cleanly without fighting old asteroids
    gl.clear(gl.DEPTH_BUFFER_BIT)
    if (relaySatGlb) {
      for (const rm of relaySatGlb.meshes) {
        rm.position.set(wx, wy, wz)
        rm.rotation.set(0.24 + Math.sin(orbAng) * 0.18, -orbAng + Math.PI * 0.5, tilt + 0.08)
        rm.scale.set(glbScale, glbScale, glbScale)
        rm.program.uniforms.uOpacity.value = fade
        gl.renderer.render({ scene: rm, camera, clear: false })
      }
    } else {
      relaySatMesh.position.set(wx, wy, wz)
      relaySatMesh.rotation.set(0.24 + Math.sin(orbAng) * 0.18, -orbAng + Math.PI * 0.5, tilt + 0.08)
      relaySatMesh.scale.set(procScale, procScale, procScale)
      propProg.uniforms.uOpacity.value = fade
      propProg.uniforms.uHeat.value = 0
      propProg.uniforms.uTint.value = [0.46, 0.42, 0.40]
      gl.renderer.render({ scene: relaySatMesh, camera, clear: false })
    }
  }

  return {
    draw,
    drawMarsRelay,
    dispose() {
      disposedZones = true
      gl.deleteTexture(plasmaTex.texture)
      for (const pack of Object.values(glbPacks)) {
        if (pack.asset) {
          for (const t of pack.asset.textures) if (t) gl.deleteTexture(t.texture)
          for (const pr of pack.asset.primitives) pr.geometry.remove()
        }
        pack.prog.remove()
      }
      if (hubbleGlb) {
        for (const t of hubbleGlb.asset.textures) if (t) gl.deleteTexture(t.texture)
        for (const pr of hubbleGlb.asset.primitives) pr.geometry.remove()
      }
      for (const p of hubbleGlbProgs) p.remove()
      if (voyagerGlb) {
        for (const pr of voyagerGlb.asset.primitives) pr.geometry.remove()
      }
      voyagerGlbProg.remove()
      if (relaySatGlb) {
        for (const t of relaySatGlb.asset.textures) if (t) gl.deleteTexture(t.texture)
        for (const pr of relaySatGlb.asset.primitives) pr.geometry.remove()
      }
      for (const p of relayGlbProgs) p.remove()
      for (const geo of [...rockGeos, hubbleGeo, voyagerGeo, relaySatGeo, ionBand.geometry, kuiperBand.geometry]) geo.remove()
      for (const prog of [propProg, burningTailProg, plasmaProg, ionBand.program, kuiperBand.program]) prog.remove()
    },
  }
}
