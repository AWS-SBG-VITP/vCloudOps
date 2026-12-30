// Parked vehicles and people, built from smooth lofted shapes. Local axes: x = forward, y = up, z = right. Metres.
// Every vertex carries a part number; the shaders at the bottom use it to pick the material.
import * as THREE from 'three'

const TAU = Math.PI * 2,
  mix = (a, b, t) => a + (b - a) * t
const lin = (K, x) => {
  for (let i = 1; i < K.length; i++)
    if (x <= K[i][0]) return mix(K[i - 1][1], K[i][1], (x - K[i - 1][0]) / (K[i][0] - K[i - 1][0]))
  return K.at(-1)[1]
}
const sup = (a, r, e) => {
  const c = Math.cos(a)
  return Math.sign(c) * Math.abs(c) ** (2 / e) * r
} // rounded-box curve

// corners that are identical get stored once, so the graphics chip works each one out once
export function weld(g) {
  const A = Object.values(g.attributes),
    n = A[0].count,
    seen = new Map(),
    ix = new Uint32Array(n),
    keep = []
  for (let i = 0; i < n; i++) {
    let k = ''
    for (const a of A)
      for (let j = 0; j < a.itemSize; j++) k += Math.round(a.array[i * a.itemSize + j] * 5e3) + ','
    let v = seen.get(k)
    if (v === undefined) {
      seen.set(k, (v = keep.length))
      keep.push(i)
    }
    ix[i] = v
  }
  for (const [k, a] of Object.entries(g.attributes)) {
    const z = a.itemSize,
      o = new Float32Array(keep.length * z)
    keep.forEach((i, j) => {
      for (let q = 0; q < z; q++) o[j * z + q] = a.array[i * z + q]
    })
    g.setAttribute(k, new THREE.BufferAttribute(o, z))
  }
  g.setIndex(new THREE.BufferAttribute(keep.length < 65536 ? new Uint16Array(ix) : ix, 1))
  return g
}
// one crowd -> several small ones by place, so the ones behind you can be skipped
export function crowds(g, cell, at, pad) {
  const per = Object.entries(g.attributes).filter(([, a]) => a.isInstancedBufferAttribute),
    n = per[0][1].count,
    C = new Map()
  for (let i = 0; i < n; i++) {
    const [x, , z] = at(i),
      k = Math.round(x / cell) + '|' + Math.round(z / cell)
    if (C.has(k)) C.get(k).push(i)
    else C.set(k, [i])
  }
  return [...C.values()].map((L) => {
    const o = new THREE.InstancedBufferGeometry(),
      b = new THREE.Box3()
    o.index = g.index
    for (const [k, a] of Object.entries(g.attributes)) if (!a.isInstancedBufferAttribute) o.setAttribute(k, a)
    for (const [k, a] of per) {
      const z = a.itemSize,
        d = new Float32Array(L.length * z)
      L.forEach((i, j) => {
        for (let q = 0; q < z; q++) d[j * z + q] = a.array[i * z + q]
      })
      o.setAttribute(k, new THREE.InstancedBufferAttribute(d, z))
    }
    o.instanceCount = L.length
    for (const i of L) for (const p of [at(i), at(i, 1)]) b.expandByPoint(new THREE.Vector3(...p))
    o.boundingSphere = b.getBoundingSphere(new THREE.Sphere())
    o.boundingSphere.radius += pad
    return o
  })
}

export const far = (f) => {
  Mesh.q = 0.42
  try {
    return f()
  } finally {
    Mesh.q = 1
  }
}

export class Mesh {
  static q = 1 // less than 1 = simpler version for far away
  p = []
  n = []
  k = []
  u = []
  // rows of points -> smooth skin. o: {ao: number | (row)=>number, uv: (row,col)=>[u,v], cap}
  skin(rows, part, o = {}) {
    const N = rows.length,
      M = rows[0].length,
      P = rows.flat().map((q) => new THREE.Vector3(...q)),
      I = []
    for (let i = 0; i < N - 1; i++)
      for (let j = 0; j < M; j++) {
        const a = i * M + j,
          b = i * M + ((j + 1) % M)
        I.push(a, b, b + M, a, b + M, a + M)
      }
    const own = P.map((_, i) => (i / M) | 0)
    if (o.cap !== false)
      for (const r of [0, N - 1]) {
        const c = P.length,
          m = new THREE.Vector3()
        for (let j = 0; j < M; j++) m.add(P[r * M + j])
        P.push(m.divideScalar(M))
        own.push(r)
        for (let j = 0; j < M; j++)
          if (r) I.push(c, r * M + j, r * M + ((j + 1) % M))
          else I.push(c, (j + 1) % M, j)
      }
    let vol = 0
    const x = new THREE.Vector3(),
      y = new THREE.Vector3(),
      z = new THREE.Vector3()
    for (let i = 0; i < I.length; i += 3) vol += P[I[i]].dot(x.crossVectors(P[I[i + 1]], P[I[i + 2]]))
    if (vol < 0) for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]] // always face outward
    const Q = P.map(() => new THREE.Vector3())
    for (let i = 0; i < I.length; i += 3) {
      const [a, b, c] = [I[i], I[i + 1], I[i + 2]]
      x.subVectors(P[b], P[a])
      y.subVectors(P[c], P[a])
      z.crossVectors(x, y)
      Q[a].add(z)
      Q[b].add(z)
      Q[c].add(z)
    }
    Q.forEach((q) => q.normalize())
    for (const i of I) {
      const a = typeof o.ao === 'function' ? o.ao(own[i]) : (o.ao ?? 1)
      this.p.push(...P[i].toArray())
      this.n.push(...Q[i].toArray())
      this.k.push(part, a)
      this.u.push(...(o.uv ? o.uv(own[i], i < N * M ? i % M : 0) : [0, 0]))
    }
    return this
  }
  up(R, part, o = {}) {
    const m = Math.max(5, Math.round((o.m ?? 10) * Mesh.q)),
      e = o.e ?? 2
    return this.skin(
      R.map(([x, y, z, rx, rz]) =>
        Array.from({ length: m }, (_, j) => {
          const a = (j / m) * TAU
          return [x + sup(a, rx, e), y, z + sup(a - Math.PI / 2, rz, e)]
        }),
      ),
      part,
      o,
    )
  } // rings stacked upward
  along(R, part, o = {}) {
    const m = Math.max(5, Math.round((o.m ?? 10) * Mesh.q)),
      e = o.e ?? 2.6
    return this.skin(
      R.map(([x, y, ry, rz, z = 0]) =>
        Array.from({ length: m }, (_, j) => {
          const a = (j / m) * TAU
          return [x, y + sup(a, ry, e), z + sup(a - Math.PI / 2, rz, e)]
        }),
      ),
      part,
      o,
    )
  } // rings stacked forward
  tube(path, r, part, o = {}) {
    const m = Math.max(3, Math.round((o.m ?? 6) * Mesh.q)),
      P = path.map((q) => new THREE.Vector3(...q)),
      rows = P.map((q, i) => {
        const t = P[Math.min(i + 1, P.length - 1)]
            .clone()
            .sub(P[Math.max(i - 1, 0)])
            .normalize(),
          a = new THREE.Vector3(0, 0, 1).cross(t)
        if (a.lengthSq() < 0.1) a.set(1, 0, 0)
        a.normalize()
        const b = t.clone().cross(a),
          R = Array.isArray(r) ? r[i] : r
        return Array.from({ length: m }, (_, j) => {
          const w = (j / m) * TAU
          return q
            .clone()
            .addScaledVector(a, Math.cos(w) * R)
            .addScaledVector(b, Math.sin(w) * R)
            .toArray()
        })
      })
    return this.skin(rows, part, o)
  }
  ball(c, r, part, o = {}) {
    const v = o.v ?? 6
    return this.up(
      Array.from({ length: v + 1 }, (_, i) => {
        const a = Math.PI * ((i / v) * 0.96 + 0.02)
        return [c[0], c[1] - Math.cos(a) * r[1], c[2], Math.sin(a) * r[0], Math.sin(a) * r[2]]
      }),
      part,
      o,
    )
  }
  quad(q, part, uv, ao = 1) {
    const a = new THREE.Vector3(...q[0]),
      n = new THREE.Vector3(...q[1])
        .sub(a)
        .cross(new THREE.Vector3(...q[2]).sub(a))
        .normalize()
    for (const i of [0, 1, 2, 0, 2, 3]) {
      this.p.push(...q[i])
      this.n.push(...n.toArray())
      this.k.push(part, ao)
      this.u.push(...uv[i])
    }
    return this
  }
  wheel(x, r, w, z, tyre, disc, segs = 20) {
    segs = Math.max(9, Math.round(segs * Mesh.q)) // tyre ring plus one flat face that the shader cuts into spokes
    const t = w * 0.5,
      prof = [
        [-t, 0.8],
        [-t, 0.93],
        [-t * 0.55, 1],
        [t * 0.55, 1],
        [t, 0.93],
        [t, 0.8],
      ],
      N = segs,
      rows = []
    for (let i = 0; i < N; i++) {
      const a = (i / N) * TAU
      rows.push(prof.map(([dz, k]) => [x + Math.cos(a) * r * k, r + Math.sin(a) * r * k, z + dz]))
    }
    rows.push(rows[0])
    this.skin(rows, tyre, { cap: false, uv: (i, j) => [i / N, j / 5], ao: 0.8 })
    const q = r * 0.84
    for (const s of disc.z)
      this.quad(
        [
          [x - q, r - q, z + s],
          [x + q, r - q, z + s],
          [x + q, r + q, z + s],
          [x - q, r + q, z + s],
        ],
        disc.part,
        [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ],
        0.8,
      )
    return this
  }
  turn(from, x, ang) {
    const c = Math.cos(ang),
      s = Math.sin(ang)
    for (let i = from * 3; i < this.p.length; i += 3) {
      for (const [A, o] of [
        [this.p, x],
        [this.n, 0],
      ]) {
        const a = A[i] - o,
          b = A[i + 2]
        A[i] = o + a * c + b * s
        A[i + 2] = -a * s + b * c
      }
    }
    return this
  } // steer the front end
  get at() {
    return this.p.length / 3
  }
  geo(G = THREE.BufferGeometry) {
    const g = new G(),
      a = (k, v, s) => g.setAttribute(k, new THREE.Float32BufferAttribute(v, s))
    a('position', this.p, 3)
    a('normal', this.n, 3)
    a('aK', this.k, 2)
    a('aU', this.u, 2)
    return weld(g)
  }
}

// part numbers: 1 paint, 2 rubber/plastic, 3 chrome, 4 seat, 5 spoked rim, 6 head lamp, 7 tail lamp, 8 engine, 10 number plate, 11 car body, 12 car rim, 14 tyre
const plate = (m, x, y, w, s) =>
  m.quad(
    [
      [x, y, -w * s],
      [x, y, w * s],
      [x, y + w * 0.62, w * s],
      [x, y + w * 0.62, -w * s],
    ],
    10,
    [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ],
  )

export function scooter() {
  const m = new Mesh()
  m.wheel(-0.6, 0.245, 0.1, 0, 14, { part: 5, z: [0.035] })
  m.along(
    [
      [-0.98, 0.66, 0.05, 0.06],
      [-0.93, 0.64, 0.1, 0.11],
      [-0.75, 0.6, 0.17, 0.165],
      [-0.5, 0.57, 0.21, 0.185],
      [-0.25, 0.55, 0.2, 0.18],
      [-0.08, 0.52, 0.17, 0.16],
      [-0.02, 0.5, 0.13, 0.13],
    ],
    1,
    { m: 14, ao: (i) => [0.95, 0.95, 0.9, 0.85, 0.85, 0.8, 0.75][i] },
  ) // tail and engine cover
  m.along(
    [
      [-0.92, 0.81, 0.025, 0.09],
      [-0.8, 0.82, 0.045, 0.135],
      [-0.55, 0.81, 0.05, 0.15],
      [-0.35, 0.785, 0.045, 0.15],
      [-0.1, 0.775, 0.045, 0.13],
      [0.0, 0.765, 0.025, 0.09],
    ],
    4,
    { m: 12 },
  )
  m.along(
    [
      [-0.12, 0.3, 0.035, 0.17],
      [0.1, 0.285, 0.03, 0.175],
      [0.36, 0.3, 0.035, 0.165],
      [0.44, 0.34, 0.04, 0.15],
    ],
    2,
    { m: 8, e: 4, ao: 0.7 },
  ) // foot board
  m.skin(
    [
      [0.47, 0.3, 0.13],
      [0.5, 0.45, 0.19],
      [0.47, 0.62, 0.205],
      [0.42, 0.78, 0.19],
      [0.38, 0.92, 0.14],
      [0.36, 0.99, 0.09],
    ].map(([x, y, w]) => [
      [x + 0.015, y, -w],
      [x + 0.075, y, -w * 0.55],
      [x + 0.1, y, 0],
      [x + 0.075, y, w * 0.55],
      [x + 0.015, y, w],
      [x - 0.035, y, w * 0.7],
      [x - 0.035, y, 0],
      [x - 0.035, y, -w * 0.7],
    ]),
    1,
    { ao: (i) => 0.7 + i * 0.06 },
  ) // leg shield
  m.tube(
    [
      [-0.86, 0.8, -0.11],
      [-1.0, 0.87, -0.09],
      [-1.0, 0.87, 0.09],
      [-0.86, 0.8, 0.11],
    ],
    0.014,
    3,
  )
  m.along(
    [
      [-1.005, 0.7, 0.035, 0.1],
      [-0.965, 0.7, 0.045, 0.115],
    ],
    7,
    { m: 8 },
  )
  plate(m, -1.012, 0.52, 0.11, -1)
  m.tube(
    [
      [-0.25, 0.3, 0.15],
      [-0.45, 0.27, 0.17],
      [-0.72, 0.3, 0.185],
      [-0.98, 0.34, 0.185],
    ],
    [0.018, 0.03, 0.052, 0.045],
    3,
    { m: 8 },
  )
  m.along(
    [
      [-0.75, 0.28, 0.09, 0.06, -0.1],
      [-0.4, 0.28, 0.11, 0.07, -0.1],
      [-0.15, 0.32, 0.08, 0.05, -0.08],
    ],
    8,
    { m: 8, ao: 0.6 },
  )
  m.tube(
    [
      [-0.18, 0.28, -0.1],
      [-0.25, 0.02, -0.24],
    ],
    0.011,
    2,
  )
  const f = m.at
  m.wheel(0.64, 0.245, 0.095, 0, 14, { part: 5, z: [0] })
  m.skin(
    [-0.35, 0.1, 0.55, 1, 1.45, 1.9].map((a) => {
      const c = 0.64 + Math.cos(a + 0.55) * 0.29,
        y = 0.245 + Math.sin(a + 0.55) * 0.29,
        i = 0.92
      return [
        [c, y, -0.075],
        [0.64 + (c - 0.64) * 1.06, 0.245 + (y - 0.245) * 1.06, 0],
        [c, y, 0.075],
        [0.64 + (c - 0.64) * i, 0.245 + (y - 0.245) * i, 0],
      ]
    }),
    1,
    { ao: 0.85 },
  )
  for (const s of [-1, 1]) {
    m.tube(
      [
        [0.64, 0.245, 0.07 * s],
        [0.56, 0.48, 0.07 * s],
      ],
      0.02,
      3,
    )
    m.tube(
      [
        [0.36, 1.04, 0.1 * s],
        [0.31, 1.06, 0.24 * s],
      ],
      0.016,
      2,
    )
    m.tube(
      [
        [0.31, 1.06, 0.24 * s],
        [0.27, 1.06, 0.36 * s],
      ],
      0.021,
      2,
    )
    m.tube(
      [
        [0.35, 1.05, 0.19 * s],
        [0.36, 1.22, 0.27 * s],
      ],
      0.007,
      2,
      { m: 4 },
    )
    m.ball([0.35, 1.25, 0.29 * s], [0.018, 0.045, 0.065], 3, { m: 8, v: 4 })
  }
  m.ball([0.39, 1.03, 0], [0.1, 0.085, 0.15], 1, { m: 12 })
  m.ball([0.455, 1.03, 0], [0.05, 0.055, 0.085], 6, { m: 10, v: 5 })
  m.turn(f, 0.42, 0.3)
  return m.geo()
}

export function moto() {
  const m = new Mesh()
  m.wheel(-0.63, 0.3, 0.11, 0, 14, { part: 5, z: [0.0] })
  m.along(
    [
      [-0.04, 0.84, 0.05, 0.07],
      [0.06, 0.86, 0.1, 0.12],
      [0.2, 0.89, 0.135, 0.15],
      [0.34, 0.9, 0.13, 0.145],
      [0.43, 0.9, 0.09, 0.1],
      [0.47, 0.9, 0.05, 0.06],
    ],
    1,
    { m: 14 },
  ) // tank
  m.along(
    [
      [-0.84, 0.9, 0.025, 0.08],
      [-0.7, 0.885, 0.045, 0.12],
      [-0.45, 0.85, 0.045, 0.13],
      [-0.2, 0.825, 0.045, 0.125],
      [0.0, 0.84, 0.035, 0.09],
    ],
    4,
    { m: 12 },
  )
  m.along(
    [
      [-1.0, 0.87, 0.025, 0.04],
      [-0.9, 0.85, 0.055, 0.08],
      [-0.65, 0.78, 0.075, 0.11],
      [-0.35, 0.72, 0.1, 0.12],
      [-0.12, 0.7, 0.09, 0.11],
    ],
    1,
    { m: 12, ao: 0.85 },
  ) // side panel and tail
  m.along(
    [
      [-1.01, 0.86, 0.03, 0.06],
      [-0.98, 0.86, 0.035, 0.065],
    ],
    7,
    { m: 8 },
  )
  plate(m, -1.0, 0.6, 0.11, -1)
  m.tube(
    [
      [-0.98, 0.82, 0],
      [-1.0, 0.62, 0],
    ],
    0.02,
    2,
  )
  m.along(
    [
      [-0.16, 0.42, 0.11, 0.1],
      [0.02, 0.4, 0.14, 0.12],
      [0.2, 0.42, 0.13, 0.1],
      [0.28, 0.44, 0.08, 0.08],
    ],
    8,
    { m: 10, e: 4, ao: 0.6 },
  )
  m.up(
    [
      [0.13, 0.5, 0, 0.085, 0.08],
      [0.15, 0.6, 0, 0.085, 0.085],
      [0.18, 0.74, 0, 0.075, 0.08],
    ],
    8,
    { m: 10, e: 4, ao: 0.6 },
  )
  m.ball([0.02, 0.4, 0.13], [0.09, 0.09, 0.03], 3, { m: 10, v: 4 })
  m.ball([0.02, 0.4, -0.13], [0.09, 0.09, 0.03], 3, { m: 10, v: 4 })
  m.tube(
    [
      [0.42, 0.88, 0],
      [0.36, 0.6, 0],
      [0.25, 0.32, 0],
      [-0.1, 0.27, 0],
      [-0.22, 0.45, 0],
      [-0.18, 0.75, 0],
    ],
    0.022,
    2,
    { ao: 0.7 },
  )
  m.tube(
    [
      [0.24, 0.62, 0.06],
      [0.33, 0.48, 0.08],
      [0.24, 0.28, 0.12],
      [-0.2, 0.25, 0.15],
      [-0.45, 0.28, 0.165],
      [-0.95, 0.38, 0.175],
    ],
    [0.018, 0.02, 0.02, 0.026, 0.045, 0.04],
    3,
    { m: 8 },
  )
  for (const s of [-1, 1]) {
    m.tube(
      [
        [-0.15, 0.38, 0.085 * s],
        [-0.63, 0.3, 0.085 * s],
      ],
      0.02,
      2,
      { ao: 0.7 },
    )
    m.tube(
      [
        [-0.6, 0.32, 0.1 * s],
        [-0.46, 0.72, 0.1 * s],
      ],
      [0.024, 0.03],
      3,
      { m: 8 },
    )
    m.tube(
      [
        [0.0, 0.3, 0.1 * s],
        [0.0, 0.3, 0.25 * s],
      ],
      0.014,
      2,
    )
    m.tube(
      [
        [-0.8, 0.87, 0.1 * s],
        [-0.99, 0.94, 0.075 * s],
      ],
      0.011,
      3,
    )
  }
  m.skin(
    [-0.2, 0.2, 0.6, 1, 1.4].map((a) => {
      const b = a + 1.35,
        x = -0.63 + Math.cos(b) * 0.345,
        y = 0.3 + Math.sin(b) * 0.345
      return [
        [x, y, -0.075],
        [x + Math.cos(b) * 0.02, y + Math.sin(b) * 0.02, 0],
        [x, y, 0.075],
        [x - Math.cos(b) * 0.015, y - Math.sin(b) * 0.015, 0],
      ]
    }),
    2,
    { ao: 0.7 },
  )
  m.tube(
    [
      [-0.05, 0.28, -0.12],
      [-0.12, 0.02, -0.27],
    ],
    0.012,
    2,
  )
  const f = m.at
  m.wheel(0.7, 0.3, 0.095, 0, 14, { part: 5, z: [0.0] })
  m.skin(
    [-0.25, 0.2, 0.6, 1, 1.4, 1.8].map((a) => {
      const b = a + 0.75,
        x = 0.7 + Math.cos(b) * 0.34,
        y = 0.3 + Math.sin(b) * 0.34
      return [
        [x, y, -0.065],
        [x + Math.cos(b) * 0.025, y + Math.sin(b) * 0.025, 0],
        [x, y, 0.065],
        [x - Math.cos(b) * 0.012, y - Math.sin(b) * 0.012, 0],
      ]
    }),
    1,
  )
  for (const s of [-1, 1]) {
    m.tube(
      [
        [0.7, 0.3, 0.085 * s],
        [0.58, 0.62, 0.085 * s],
        [0.47, 0.94, 0.085 * s],
      ],
      [0.026, 0.024, 0.018],
      3,
      { m: 8 },
    )
    m.tube(
      [
        [0.46, 0.96, 0.05 * s],
        [0.44, 1.02, 0.16 * s],
        [0.36, 1.04, 0.3 * s],
      ],
      0.012,
      3,
    )
    m.tube(
      [
        [0.36, 1.04, 0.27 * s],
        [0.33, 1.045, 0.39 * s],
      ],
      0.019,
      2,
    )
    m.tube(
      [
        [0.41, 1.03, 0.22 * s],
        [0.42, 1.17, 0.29 * s],
      ],
      0.006,
      2,
      { m: 4 },
    )
    m.ball([0.41, 1.2, 0.32 * s], [0.016, 0.04, 0.06], 3, { m: 8, v: 4 })
    m.ball([0.55, 0.84, 0.17 * s], [0.035, 0.025, 0.03], 6, { m: 6, v: 4 })
    m.tube(
      [
        [0.52, 0.84, 0.07 * s],
        [0.54, 0.84, 0.15 * s],
      ],
      0.008,
      2,
      { m: 4 },
    )
  }
  m.ball([0.55, 0.9, 0], [0.09, 0.11, 0.105], 1, { m: 12 })
  m.ball([0.6, 0.895, 0], [0.055, 0.08, 0.082], 6, { m: 10, v: 5 })
  m.along(
    [
      [0.42, 1.0, 0.03, 0.06],
      [0.48, 1.02, 0.035, 0.075],
      [0.52, 0.99, 0.02, 0.05],
    ],
    2,
    { m: 8 },
  )
  m.turn(f, 0.48, 0.34)
  return m.geo()
}

// 0 hatchback, 1 sedan, 2 SUV. Side glass, doors and lamps are drawn by the shader from these same numbers (CARS below).
const CAR = [
  {
    top: [
      [-1.9, 0.66],
      [-1.84, 0.9],
      [-1.74, 1.06],
      [-1.45, 1.42],
      [-1.1, 1.49],
      [-0.4, 1.53],
      [0.15, 1.45],
      [0.82, 1.0],
      [1.35, 0.9],
      [1.72, 0.78],
      [1.86, 0.62],
    ],
    belt: 0.93,
    w: 0.84,
  },
  {
    top: [
      [-2.12, 0.7],
      [-2.06, 0.96],
      [-1.4, 1.04],
      [-0.85, 1.4],
      [-0.45, 1.47],
      [0.05, 1.42],
      [0.78, 0.98],
      [1.4, 0.88],
      [1.8, 0.76],
      [1.94, 0.6],
    ],
    belt: 0.91,
    w: 0.86,
  },
  {
    top: [
      [-1.98, 0.76],
      [-1.94, 1.02],
      [-1.88, 1.16],
      [-1.7, 1.62],
      [-1.3, 1.68],
      [-0.4, 1.7],
      [0.25, 1.62],
      [0.82, 1.14],
      [1.45, 1.06],
      [1.8, 0.94],
      [1.92, 0.74],
    ],
    belt: 1.06,
    w: 0.9,
  },
]
export function car(kind) {
  const C = CAR[kind],
    m = new Mesh(),
    a = C.top[0][0],
    b = C.top.at(-1)[0],
    X = [
      ...new Set(
        [...C.top.map((t) => t[0]), ...Array.from({ length: 13 }, (_, i) => mix(a, b, i / 12))].map(
          (x) => +x.toFixed(3),
        ),
      ),
    ]
      .sort((p, q) => p - q)
      .filter((x, i, A) => !i || x - A[i - 1] > 0.035 || i === A.length - 1)
  const V = [-1, -1, -0.8, -0.5, -0.1, 0, 0.5, 1, 1.5, 2],
    rows = X.map((x) => {
      const e = Math.min(x - a, b - x),
        W = C.w * (0.74 + 0.26 * Math.min(1, e / 0.42) ** 0.5),
        yb = 0.2 + 0.16 * Math.max(0, 1 - e / 0.45),
        yT = lin(C.top, x),
        yB = Math.min(C.belt, yT - 0.05),
        h = yT - yB,
        wr = W * 0.955 - 0.24 * Math.min(1, h / 0.5)
      const H = [
        [0, yb],
        [W * 0.82, yb],
        [W * 0.975, yb + 0.08],
        [W, mix(yb, yB, 0.5)],
        [W * 0.99, yB - 0.05],
        [W * 0.955, yB],
        [mix(W * 0.955, wr, 0.5), yB + h * 0.45],
        [wr, yB + h * 0.86],
        [wr * 0.8, yB + h * 0.985],
        [0, yT],
      ]
      return [
        ...H.map(([z, y]) => [x, y, z]),
        ...H.slice(1, -1)
          .reverse()
          .map(([z, y]) => [x, y, -z]),
      ]
    })
  m.skin(rows, 11, { uv: (_, j) => [kind, V[j < 10 ? j : 18 - j]] })
  for (const x of [1.2, -1.22])
    for (const s of [-1, 1]) m.wheel(x, 0.305, 0.2, (C.w - 0.13) * s, 14, { part: 12, z: [0.085 * s] }, 22)
  for (const s of [-1, 1])
    m.along(
      [
        [0.7, C.belt + 0.07, 0.03, 0.03, (C.w + 0.07) * s],
        [0.66, C.belt + 0.08, 0.06, 0.085, (C.w + 0.08) * s],
        [0.58, C.belt + 0.08, 0.055, 0.08, (C.w + 0.08) * s],
      ],
      1,
      { m: 8 },
    )
  plate(m, b + 0.012, 0.44, 0.2, 1)
  plate(m, a - 0.012, 0.62, 0.2, -1)
  return m.geo()
}

// part numbers: 20 arm, 21 hand, 22 head, 23 neck, 24 short hair, 25 long hair, 26 shirt, 27 sleeve, 28 hips, 29 leg, 30 shoe, 31 backpack, 32 kurta, 33 phone, 34 contact shadow
export function person(disc) {
  const m = new Mesh()
  for (const s of [-1, 1]) {
    m.up(
      [
        [-0.015, 0.055, 0.092 * s, 0.058, 0.05],
        [-0.012, 0.1, 0.092 * s, 0.062, 0.054],
        [-0.015, 0.28, 0.092 * s, 0.066, 0.058],
        [0.005, 0.46, 0.09 * s, 0.068, 0.062],
        [0.01, 0.54, 0.09 * s, 0.072, 0.066],
        [0.005, 0.7, 0.088 * s, 0.084, 0.076],
        [0.002, 0.86, 0.084 * s, 0.096, 0.086],
        [0.004, 0.95, 0.074 * s, 0.08, 0.076],
      ],
      29,
      { m: 10, ao: (i) => [0.7, 0.85, 1, 1, 1, 0.95, 0.75, 0.6][i] },
    )
    m.along(
      [
        [-0.095, 0.045, 0.035, 0.032, 0.092 * s],
        [-0.06, 0.06, 0.058, 0.042, 0.092 * s],
        [0.0, 0.055, 0.055, 0.045, 0.094 * s],
        [0.08, 0.042, 0.042, 0.05, 0.098 * s],
        [0.15, 0.034, 0.032, 0.044, 0.098 * s],
        [0.185, 0.028, 0.018, 0.026, 0.096 * s],
      ],
      30,
      { m: 10, ao: (i) => [0.7, 0.7, 0.75, 0.85, 0.9, 0.9][i] },
    )
    m.up(
      [
        [0.02, 0.845, 0.262 * s, 0.022, 0.017],
        [0.012, 0.89, 0.258 * s, 0.026, 0.021],
        [0.008, 1.0, 0.245 * s, 0.033, 0.03],
        [0.0, 1.12, 0.23 * s, 0.037, 0.035],
        [-0.002, 1.2, 0.222 * s, 0.041, 0.039],
        [-0.004, 1.32, 0.206 * s, 0.046, 0.043],
        [-0.004, 1.375, 0.188 * s, 0.044, 0.04],
        [-0.004, 1.405, 0.165 * s, 0.026, 0.028],
      ],
      20,
      { m: 8, ao: (i) => [1, 1, 1, 0.95, 0.9, 0.8, 0.85, 1][i] },
    )
    m.up(
      [
        [-0.004, 1.165, 0.227 * s, 0.06, 0.054],
        [-0.004, 1.22, 0.22 * s, 0.058, 0.053],
        [-0.004, 1.33, 0.204 * s, 0.058, 0.053],
        [-0.004, 1.375, 0.19 * s, 0.054, 0.049],
        [-0.004, 1.408, 0.172 * s, 0.042, 0.042],
        [-0.004, 1.425, 0.15 * s, 0.02, 0.024],
      ],
      27,
      { m: 10, ao: (i) => [0.75, 0.85, 0.85, 0.92, 1, 1][i] },
    )
    m.up(
      [
        [0.03, 0.675, 0.268 * s, 0.014, 0.01],
        [0.034, 0.71, 0.268 * s, 0.028, 0.014],
        [0.03, 0.77, 0.268 * s, 0.042, 0.017],
        [0.022, 0.82, 0.265 * s, 0.034, 0.018],
        [0.018, 0.86, 0.262 * s, 0.024, 0.018],
      ],
      21,
      { m: 8 },
    )
    m.tube(
      [
        [0.035, 0.81, 0.262 * s],
        [0.066, 0.775, 0.258 * s],
        [0.074, 0.735, 0.256 * s],
      ],
      [0.012, 0.012, 0.008],
      21,
    )
  }
  m.up(
    [
      [0.0, 0.825, 0, 0.06, 0.085],
      [0.002, 0.9, 0, 0.108, 0.168],
      [0.002, 0.98, 0, 0.102, 0.164],
      [0.0, 1.03, 0, 0.1, 0.155],
    ],
    28,
    { m: 14, e: 2.3, ao: (i) => [0.5, 0.75, 0.85, 0.8][i] },
  )
  m.up(
    [
      [-0.004, 0.9, 0, 0.136, 0.186],
      [-0.002, 0.98, 0, 0.127, 0.178],
      [0.004, 1.08, 0, 0.112, 0.16],
      [0.01, 1.2, 0, 0.12, 0.168],
      [0.012, 1.29, 0, 0.124, 0.178],
      [0.006, 1.35, 0, 0.114, 0.182],
      [0.0, 1.395, 0, 0.098, 0.165],
      [-0.004, 1.43, 0, 0.082, 0.13],
      [-0.008, 1.458, 0, 0.068, 0.092],
      [-0.008, 1.482, 0, 0.06, 0.066],
    ],
    26,
    { m: 18, e: 2.15, ao: (i) => [0.85, 0.9, 0.95, 1, 1, 1, 1, 0.95, 0.85, 0.7][i] },
  )
  m.up(
    [
      [0.0, 0.5, 0, 0.185, 0.245],
      [0.0, 0.62, 0, 0.17, 0.225],
      [0.0, 0.78, 0, 0.15, 0.205],
      [0.0, 0.92, 0, 0.132, 0.188],
      [0.0, 1.02, 0, 0.122, 0.172],
    ],
    32,
    { m: 16, cap: false, ao: (i) => [0.9, 0.9, 0.95, 1, 1][i] },
  )
  m.up(
    [
      [-0.012, 1.44, 0, 0.06, 0.062],
      [-0.004, 1.49, 0, 0.05, 0.052],
      [0.004, 1.55, 0, 0.05, 0.052],
    ],
    23,
    { m: 10, ao: (i) => [0.7, 0.6, 0.45][i] },
  )
  // head: chin to crown, with a nose
  const H = [
      [0.04, 1.515, 0.028, 0.024],
      [0.026, 1.53, 0.062, 0.044],
      [0.016, 1.56, 0.08, 0.06],
      [0.01, 1.595, 0.087, 0.069],
      [0.006, 1.635, 0.092, 0.074],
      [0.002, 1.67, 0.096, 0.076],
      [0.0, 1.71, 0.092, 0.073],
      [-0.002, 1.745, 0.07, 0.056],
      [-0.002, 1.762, 0.03, 0.024],
    ],
    M = 16
  m.skin(
    H.map(([x, y, rx, rz], i) =>
      Array.from({ length: M }, (_, j) => {
        const a = (j / M) * TAU,
          f =
            j === 0
              ? [0, 0.002, 0.004, 0.024, 0.012, 0.002, 0, 0, 0][i]
              : j === 1 || j === M - 1
                ? [0, 0, 0.002, 0.003, -0.004, 0, 0, 0, 0][i]
                : 0
        return [x + Math.cos(a) * rx + f, y, Math.sin(a) * rz]
      }),
    ),
    22,
    { ao: (i) => [0.7, 0.8, 0.95, 1, 1, 1, 1, 1, 1][i] },
  )
  for (const s of [-1, 1])
    m.ball([-0.004, 1.625, 0.077 * s], [0.018, 0.03, 0.009], 22, { m: 6, v: 4, ao: 0.85 })
  const hair = (rows, part, ao) =>
    m.skin(
      rows.map(([x, y, rx, rz, cut]) =>
        Array.from({ length: M }, (_, j) => {
          const a = (j / M) * TAU,
            c = Math.cos(a),
            front = Math.max(0, (c - cut) / (1 - cut)),
            k = 1 - 0.3 * Math.min(1, front * 2.2)
          return [
            x + c * rx * (c > 0 ? k : 1),
            y + (c < 0 ? c * 0.004 : 0),
            Math.sin(a) * rz * (c > cut ? 0.97 * mix(1, 0.9, Math.min(1, front * 3)) : 1),
          ]
        }),
      ),
      part,
      { ao },
    )
  hair(
    [
      [-0.03, 1.56, 0.062, 0.058, -0.35],
      [-0.024, 1.6, 0.082, 0.076, -0.15],
      [-0.016, 1.645, 0.093, 0.083, 0.05],
      [-0.008, 1.69, 0.102, 0.086, 0.4],
      [-0.002, 1.722, 0.112, 0.086, 0.95],
      [0.002, 1.758, 0.098, 0.076, 0.99],
      [-0.004, 1.784, 0.058, 0.046, 0.99],
      [-0.006, 1.792, 0.02, 0.016, 0.99],
    ],
    24,
    (i) => [0.6, 0.75, 0.9, 1, 1, 1, 1, 1][i],
  )
  hair(
    [
      [-0.095, 1.26, 0.03, 0.07, -0.6],
      [-0.092, 1.33, 0.042, 0.092, -0.6],
      [-0.075, 1.43, 0.058, 0.1, -0.6],
      [-0.05, 1.52, 0.072, 0.096, -0.4],
      [-0.034, 1.6, 0.086, 0.092, -0.1],
      [-0.016, 1.665, 0.1, 0.09, 0.15],
      [-0.006, 1.716, 0.108, 0.088, 0.85],
      [-0.002, 1.758, 0.097, 0.078, 0.99],
      [-0.004, 1.784, 0.06, 0.048, 0.99],
      [-0.006, 1.793, 0.02, 0.016, 0.99],
    ],
    25,
    (i) => [0.7, 0.75, 0.75, 0.7, 0.8, 0.95, 1, 1, 1, 1][i],
  )
  m.up(
    [
      [-0.02, 1.385, 0, 0.098, 0.14],
      [-0.04, 1.415, 0, 0.122, 0.15],
      [-0.05, 1.465, 0, 0.122, 0.132],
      [-0.048, 1.505, 0, 0.1, 0.108],
      [-0.03, 1.5, 0, 0.07, 0.078],
    ],
    35,
    { m: 16, ao: (i) => [0.8, 0.9, 1, 1, 0.6][i] },
  )
  m.up(
    [
      [-0.205, 0.985, 0, 0.075, 0.13],
      [-0.215, 1.01, 0, 0.1, 0.15],
      [-0.215, 1.18, 0, 0.108, 0.158],
      [-0.205, 1.34, 0, 0.098, 0.15],
      [-0.185, 1.43, 0, 0.07, 0.115],
      [-0.175, 1.455, 0, 0.035, 0.06],
    ],
    31,
    { m: 14, e: 3.2, ao: (i) => [0.7, 0.85, 1, 1, 1, 1][i] },
  )
  m.up(
    [
      [-0.315, 1.02, 0, 0.022, 0.105],
      [-0.325, 1.06, 0, 0.034, 0.118],
      [-0.325, 1.18, 0, 0.034, 0.118],
      [-0.312, 1.215, 0, 0.018, 0.1],
    ],
    31,
    { m: 10, e: 3.2 },
  )
  m.up(
    [
      [0.062, 0.69, 0.262, 0.006, 0.036],
      [0.062, 0.835, 0.262, 0.006, 0.036],
    ],
    33,
    { m: 8, e: 6 },
  )
  const D = 10
  for (let i = 0; i < D; i++) {
    const a = (i / D) * TAU,
      b = ((i + 1) / D) * TAU
    m.p.push(
      0,
      0.02,
      0,
      Math.cos(b) * 0.34,
      0.02,
      Math.sin(b) * 0.3,
      Math.cos(a) * 0.34,
      0.02,
      Math.sin(a) * 0.3,
    )
    for (let k = 0; k < 3; k++) {
      m.n.push(0, 1, 0)
      m.k.push(34, k ? 0 : 1)
      m.u.push(0, 0)
    }
  }
  if (disc) for (const k of ['p', 'n', 'k', 'u']) m[k] = m[k].slice(-(k === 'p' || k === 'n' ? 90 : 60))
  else for (const k of ['p', 'n', 'k', 'u']) m[k].length -= k === 'p' || k === 'n' ? 90 : 60
  return m.geo(THREE.InstancedBufferGeometry)
}

// ---------- shaders ----------
const VARY = `varying vec3 vP; varying float vK,vA; attribute vec2 aK,aU;\n`
// HEAD = varyings, wind functions; filled in by world.js
export const VEH_VERT = (HEAD) =>
  HEAD +
  VARY +
  `void main(){ vP=position; vK=aK.x; vA=aK.y; vUv=aU; vF=0.; vC=vec3(1.);
#ifdef USE_INSTANCING_COLOR
 vC=instanceColor.rgb;
#endif
 mat4 m=modelMatrix*instanceMatrix; vec3 go=vec3(m[3].x,0.,m[3].z); float gd=.34+.38*fract(sin(dot(go.xz,vec2(12.98,78.23)))*43758.5), g=clamp((uGrow-gd)/.22,0.,1.); vec4 w=m*vec4(position,1.); w.xyz=go+(w.xyz-go)*g*(1.+.22*sin(g*3.1416)); vN=normalize(mat3(m)*normal); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`

const FVARY = `varying vec3 vP; varying float vK,vA;
float aa(float d){ return 1.-smoothstep(0.,1.,d/max(fwidth(d),1e-5)+.5); } // 1 inside (d<0), one pixel soft
float bx(vec2 p,vec2 c,vec2 h){ vec2 q=abs(p-c)-h; return max(q.x,q.y); }
`
export const VEH_FRAG =
  FVARY +
  `void main(){ int K=int(vK+.5); vec3 n=normalize(vN),p=vP,c=vC; float ink=0.,glow=0.,D=distance(vW,cameraPosition),nr=1.-smoothstep(14.,55.,D); gA=vA; gW=0.;
 vec4 z=texture2D(uNoise,p.xy*.9+p.z*.6+vC.rg*3.), y=texture2D(uNoise,p.xy*.23+p.zz*.31+vC.bg*5.);
 if(K==5||K==12){ if(!gl_FrontFacing) n=-n; float r=length(vUv), a=atan(vUv.y,vUv.x), t=K==5?abs(sin(a*2.5)):abs(sin(a*2.5+.4)); float sp=K==5?.055/max(r,.1):.10/max(r,.12)+.10; bool solid=r<.20||r>.86||t<sp*2.4; if(r>1.) discard; if(!solid){ if(K==5) discard; c=vec3(.05,.045,.07); gR=.9; } else { c=K==5?vec3(.30,.28,.35):vec3(.70,.68,.74); gR=.28; gM=.8; gS=.08; ink=(r<.20?aa(abs(r-.19)-.012):aa(abs(r-.88)-.012))*.6*nr; } }
 else if(K==14){ c=vec3(.10,.09,.125); gR=.88; ink=step(.2,vUv.y)*step(vUv.y,.8)*aa(abs(fract(vUv.x*34.+abs(vUv.y-.5)*2.)-.5)-.10)*.5*nr; }
 else if(K==2){ c=vec3(.115,.10,.145); gR=.55; }
 else if(K==3){ c=vec3(.78,.76,.82); gR=.17; gM=.9; gS=.1; gC=1.; }
 else if(K==4){ c=vec3(.13,.11,.15)*(.9+.25*z.r); gR=.46; ink=aa(abs(abs(p.z)-.115)-.003)*.6*nr; }
 else if(K==6){ c=vec3(.97,.93,.82); gR=.06; gS=.09; gG=.75; }
 else if(K==7){ c=vec3(.86,.07,.10); gR=.12; gC=1.; glow=.25; gT=.35; gTT=vec3(1.4,.2,.15); }
 else if(K==8){ c=vec3(.36,.34,.40); gR=.42; gM=.7; ink=aa(abs(fract(p.y*26.)-.5)-.16)*.65*nr*step(.46,p.y); }
 else if(K==10){ if(!gl_FrontFacing) n=-n; vec2 u=vUv; c=vec3(.96,.95,.90); gR=.4; float ch=step(.10,u.x)*step(u.x,.90)*step(.3,fract(u.x*9.))*step(.22,u.y)*step(u.y,.78)*step(.35,texture2D(uNoise,vec2(floor(u.x*9.)*.13,u.y*.12)+vC.rg).b); ink=max(ch*nr,aa(.045-min(min(u.x,1.-u.x),min(u.y,1.-u.y)*.6))*.9); }
 else { gR=.24; gM=.12; gS=.05; gC=1.;
  if(K==11){ // car body: glass, doors, lamps, grille and wheel arches from the side profile
   float s=abs(p.z), v=vUv.y; int q=int(vUv.x+.5); vec4 A=q==0?vec4(.80,.12,-1.62,-1.36):q==1?vec4(.76,.02,-1.22,-.80):vec4(.80,.23,-1.80,-1.62); float B=q==0?-.40:q==1?-.38:-.42, blt=q==2?1.06:q==0?.93:.91;
   float ar=min(distance(p.xy,vec2(1.2,.305)),distance(p.xy,vec2(-1.22,.305))); if(s>.42&&ar<.365&&v<0.) discard; if(!gl_FrontFacing){ gl_FragColor=vec4(mix(paperAt()*.35,vec3(.07,.04,.10),smoothstep(0.,.9,flood(vW,.5))),1.); return; }
   float xf=mix(A.x,A.y,clamp(v,0.,1.))-.07, xr=mix(A.z,A.w,clamp(v,0.,1.))+.09, sd=max(max(.07-v,v-.93)*.45,max(p.x-xf,xr-p.x)); sd=max(sd,.028-abs(p.x-B)); if(q==2) sd=max(sd,.028-abs(p.x+1.12)); if(v>1.03) sd=1.;
   float ws=v>.99?max(s-.60,max(p.x-A.x+.05,A.y+.05-p.x)):1., rs=v>.99?max(s-.56,max(p.x-A.w+.03,A.z+(q==0?-.08:q==2?-.05:-.10)-p.x)):1.; float g=min(sd,min(ws,rs)), wm=aa(g); c=mix(c,vec3(.13,.11,.20),wm); gG=aa(g+.012); ink=aa(abs(g)-.010)*.85;
   float side=step(-.92,v)*step(v,.98)*step(.45,s); ink=max(ink,side*(1.-wm)*step(.30,p.y)*max(aa(abs(p.x-B)-.004),max(aa(abs(p.x-.72-(p.y-.6)*.12)-.004),aa(abs(p.x+1.18-(p.y-.6)*.25)-.004)*step(.66,p.y)))*.7*nr);
   float hd=min(bx(p.xy,vec2(.42,blt-.13),vec2(.075,.014)),bx(p.xy,vec2(-.72,blt-.13),vec2(-0.+.075,.014)))+(1.-side); c=mix(c,vec3(.12),aa(hd)*.8);
   float cl=max(p.y-.31,ar-.40); cl=min(p.y-.30,max(ar-.405,p.y-.72)); if(v<0.&&aa(cl)>.5){ c=vec3(.13,.115,.16); gR=.7; gM=0.; gC=0.; }
   float fr=q==1?1.62:1.52, hl=p.x>0.?max(fr-p.x+(p.y-.6)*.4,max(.44-s,abs(p.y-(q==2?.86:.70)-(1.75-p.x)*.12)-.055)):1., tl=p.x<0.?max(p.x+(q==1?1.92:1.74),max(.40-s,abs(p.y-(q==2?1.02:.86))-.10)):1.; if(aa(hl)>.5){ c=vec3(.96,.94,.88); gG=.6; gC=0.; } if(aa(tl)>.5){ c=vec3(.80,.06,.10); glow=.22; } ink=max(ink,max(aa(abs(hl)-.008),aa(abs(tl)-.008))*.8*nr);
   float gr=p.x>1.5?bx(vec2(s,p.y),vec2(0.,q==2?.70:.56),vec2(.32,.06)):1.; if(aa(gr)>.5){ c=vec3(.09,.08,.12)*(.7+.9*step(.5,fract(p.y*28.))); gC=0.; gR=.5; } ink=max(ink,step(1.2,v)*step(A.x+.02,p.x)*aa(abs(s-.62)-.004)*.5*nr); }
  // imperfections: fine scratches and a dull patch in the clear coat
  float sc=smoothstep(.70,.80,texture2D(uNoise,vec2(p.x*.35+p.y*2.6,p.y*.4+p.z)).g)*nr*(1.-gG); c=mix(c,c*1.22+.05,sc*.28); gR=clamp(gR+smoothstep(.52,.75,y.a)*.16,.05,1.); }
 float du=(smoothstep(.72,.08,p.y)*.55+smoothstep(.45,.75,y.r)*.22+max(n.y,0.)*.16)*(.45+.8*z.a)*uWear; if(K==14) du*=1.3; if(glow<=0.) c=mix(c,vec3(.66,.49,.38),clamp(du,0.,.62)*(1.-gG*.6)); gR=mix(gR,.85,clamp(du,0.,.5)*.8); gC*=1.-clamp(du,0.,.8)*.7; gG*=1.-.35*smoothstep(.5,.7,z.r);
 float rim=1.-smoothstep(.10,.30,abs(dot(n,normalize(cameraPosition-vW)))); ink=max(ink,rim*.62*(1.-smoothstep(25.,80.,D))*(K==5||K==12||K==10?0.:1.));
 gl_FragColor=vec4(finish(c,n,ink,glow),1.); }`

export const PPL_VERT = (HEAD) =>
  HEAD +
  VARY +
  `attribute vec4 iA,iB,iC; attribute vec3 iS,iT,iK; varying vec3 vS,vT,vSk; varying vec2 vI; uniform vec3 uSun;
void rt(inout vec2 p,inout vec2 n,vec2 c,float a){ float s=sin(a),k=cos(a); mat2 m=mat2(k,s,-s,k); p=m*(p-c)+c; n=m*n; } // + swings a hanging limb forward
bool has(float b){ return mod(floor(iC.y/b),2.)>.5; }
void main(){ vP=position; vK=aK.x; vA=aK.y; vUv=aU; vF=0.; vC=vec3(1.); vS=iS; vT=iT; vSk=iK; vI=iC.xy; int K=int(aK.x+.5); vec3 p=position,n=normal; float L=iB.z, wk=step(.01,L), sd=iC.x, T=uTime+sd*40., sg=sign(p.z);
 bool hide=(K==24&&has(1.))||(K==25&&!has(1.))||(K==31&&!has(2.))||(K==32&&!has(4.))||(K==33&&(iC.w<.5||iC.w>1.5))||(K==35&&!has(16.)); bool sit=iC.w>3.5&&iC.w<5.5, gnd=sit&&iC.w<4.5;
#ifdef CAST
 float con=K==34?1.:0.;
#ifdef DISC
 hide=K!=34;
#else
 hide=hide||K==34;
#endif
#else
 hide=hide||K==34;
#endif
 float slim=has(1.)?1.:0.; if(K==26||K==27||K==20||K==21||K==33) p.z*=1.-.09*slim; if(K==26) p.xz*=1.-slim*.07*exp(-pow((p.y-1.08)/.09,2.));
 // walk cycle: feet travel as far as the body does, the back knee folds while its leg swings through
 float LL=max(2.*L,1.), u=mod(iA.w+uTime*(1.12+.3*sd),LL), ph=u*6.28318*floor(LL/1.45+.5)/LL, sw=ph+(sg>0.?0.:3.14159), st=.40;
 bool leg=K==29||K==30, arm=K==20||K==21||K==27||K==33; float bob=wk*-.92*(1.-cos(st*sin(ph)));
 if(leg){ float hp=smoothstep(.97,.80,p.y), a=wk*st*sin(sw), kn=wk*(.10+.85*pow(max(0.,cos(sw-.25)),1.6)), an=0.; if(wk<.5){ a=sg*(.05+.05*sd); kn=.05+(sd>.5&&sg>0.?.16:0.); } if(sit){ a=(gnd?2.16:1.48)+sg*.06*(sd-.5); kn=(gnd?1.80+.25*sd*step(0.,sg):1.42); } if(K==30) rt(p.xy,n.xy,vec2(0.,.09),wk*(.30*max(0.,sin(sw))-.35*max(0.,-sin(sw))*step(0.,cos(sw)))+(sit?kn-a:wk<.5?kn*.5:0.)); rt(p.xy,n.xy,vec2(0.,.50),-kn*smoothstep(.57,.43,p.y)); rt(p.xy,n.xy,vec2(0.,.92),a*hp); }
 if(K==32){ float h=smoothstep(.98,.5,position.y); p.x+=h*wk*.16*st*sin(sw)*sg*abs(p.z)*6.; float g=gust(iA.xz); p.xz+=vec2(sin(T*3.1+p.z*9.),cos(T*2.7+p.x*8.))*h*(.010+.03*g); }
 if(arm){ float A=wk*-.34*sin(sw), E=wk*(.22+.16*max(0.,-sin(sw))), O=0.; if(wk<.5){ A=.03; E=.16; }
  if(iC.w>.5&&iC.w<1.5&&sg>0.){ A=.32; E=1.62; O=.55; } if(iC.w>1.5&&iC.w<2.5&&sg>0.){ A=.30+.10*sin(T*1.7); E=1.15+.35*sin(T*2.3); O=.25; } if(iC.w>2.5&&iC.w<3.5){ A=.10; E=2.05; O=.42; } if(gnd){ A=-.66; E=.06; O=.20; } else if(sit){ A=.52; E=1.05; } if(iC.w>5.5&&sg>0.){ A=2.25+.10*sin(T*1.3); E=.35; }
  float e=smoothstep(1.17,1.07,p.y); if(K==33||K==21) e=1.; rt(p.xy,n.xy,vec2(0.,1.12),E*e); if(e>0.&&O>0.){ vec2 q=vec2(p.x,(p.z-.23*sg)*sg),m2=vec2(n.x,n.z*sg); rt(q,m2,vec2(0.),-O*e); p.x=q.x; p.z=q.y*sg+.23*sg; n.x=m2.x; n.z=m2.y*sg; } rt(p.xy,n.xy,vec2(0.,1.41),A); }
 float up=smoothstep(.95,1.4,position.y); if(K==22||K==23||K==24||K==25){ float h=smoothstep(1.44,1.54,position.y), nod=(iC.w>.5&&iC.w<1.5?-.42:gnd?.44+.06*sin(T*.7):.05*sin(T*.9))*h, yw=(wk>.5?.12:sit?.14:.38)*sin(T*.45)*h; if(K==25) nod*=.4; rt(p.xy,n.xy,vec2(0.,1.50),nod); rt(p.xz,n.xz,vec2(0.),yw); if(K==25){ float g=gust(iA.xz), f=smoothstep(1.56,1.26,position.y); p.xz+=(vec2(sin(T*4.1+p.z*22.),cos(T*3.3+p.z*14.))*(.006+.022*g)+vec2(-.05*g,0.))*f; } }
 if(leg==false){ rt(p.xz,n.xz,vec2(0.),wk*.09*sin(ph)*(K==28?-1.:1.)*(K==32?0.:1.)); p.y+=.004*sin(T*1.6)*up; rt(p.xy,n.xy,vec2(0.,.95),(gnd?.24:sit?-.05:-wk*.045)*(sit?(arm?1.:smoothstep(.88,1.,position.y)):up)); if(K==26&&has(16.)) p.xz*=1.06; if(wk<.5) p.z+=.012*sin(T*.5)*up; }
 if(K==34){ p=position; n=normal; } else p.y+=bob-(gnd?.74:sit?.40:0.);
 // walk to the end of the path, turn round, come back
 float back=wk*3.14159*(u<.5?1.+smoothstep(-.5,.5,u):u>LL-.5?1.+smoothstep(LL-.5,LL+.5,u):smoothstep(L-.5,L+.5,u)), hd=iB.w+(wk>.5?back:.10*sin(T*.3)), s=u<L?u:LL-u; vec2 f=vec2(cos(hd),sin(hd)); vec3 o=vec3(iA.xyz)+vec3(iB.x,0.,iB.y)*s*wk;
#ifdef ASIDE
 // people step around the visitor instead of walking through the camera
 { vec2 e=o.xz-cameraPosition.xz, g=wk>.5?iB.xy:vec2(1.,0.), m=vec2(-g.y,g.x); float al=dot(e,g), la=dot(e,m); if(abs(cameraPosition.y-o.y)<3.2) o.xz+=m*(la<0.?-1.:1.)*max(0.,1.75-abs(la))*(1.-smoothstep(1.2,3.6,abs(al))); }
#endif
 p*=iC.z*smoothstep(.9,1.,uGrow); vec3 w=o+vec3(p.x*f.x-p.z*f.y,p.y,p.x*f.y+p.z*f.x); vN=normalize(vec3(n.x*f.x-n.z*f.y,n.y,n.x*f.y+n.z*f.x));
#ifdef CAST
 float hgt=max(w.y-o.y,0.); vA=con>.5?-aK.y:hgt; w-=uSun*hgt/uSun.y; w.y=o.y+.045;
#endif
 vW=w; gl_Position=hide?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(w,1.); }`

export const PPL_FRAG =
  FVARY +
  `uniform sampler2D uHood; varying vec3 vS,vT,vSk; varying vec2 vI; bool has(float b){ return mod(floor(vI.y/b+.001),2.)>.5; }
void main(){ int K=int(vK+.5); vec3 n=normalize(vN),p=vP,c=vS; float ink=0.,sd=vI.x,D=distance(vW,cameraPosition),nr=1.-smoothstep(10.,34.,D),s=abs(p.z); gA=vA; gR=.86;
 vec4 z=texture2D(uNoise,vec2(p.z*1.1+p.x*.9,p.y*.75)+sd*7.), w=texture2D(uNoise,vec2(p.z+p.x,p.y)*5.+sd); bool skin=K==21||K==22||K==23||(K==20&&!has(8.)), cloth=!skin&&K!=24&&K!=25&&K!=30&&K!=33;
 if(skin){ c=vSk*(.94+.12*z.r); gR=.48; gS=.045; gT=.34; gTT=vec3(1.45,.62,.36);
  if(K==22&&p.x>.02){ vec2 q=vec2(s,p.y-1.635); c=mix(c,c*vec3(1.08,.86,.80),exp(-dot((q-vec2(.040,-.030))*30.,(q-vec2(.040,-.030))*30.))*.6); float ew=length((q-vec2(.031,.004))/vec2(.0150,.0080))-1., ir=length(q-vec2(.031,.004))-.0068; c=mix(c,vec3(.95,.93,.92),aa(ew*.01)); if(ew<0.) c=mix(c,vec3(.10,.05,.05),aa(ir)); ink=max(aa(abs(ew*.008)-.0014)*step(q.y,.02)*step(.002,q.y),aa(max(abs(q.y-.0225+abs(q.x-.032)*.22)-.0032,abs(q.x-.034)-.017)))*.9; float mo=max(abs(q.y+.062-q.x*q.x*4.)-.0052,q.x-.022); c=mix(c,vSk*vec3(.80,.48,.46),aa(mo)); ink=max(ink,aa(max(abs(q.y+.062-q.x*q.x*4.)-.0010,q.x-.021))*.7); ink=max(ink,aa(length((q-vec2(.008,-.036))/vec2(1.3,.7))-.0040)*.5);
   if(!has(1.)&&sd>.45) c=mix(c,vec3(.13,.09,.10),smoothstep(-.030,-.052,q.y+max(0.,.02-q.x)*.2)*(1.-aa(mo-.004))*(sd>.75?.72:.30)); ink*=nr; } }
 else if(K==24||K==25){ float st=texture2D(uNoise,vec2(atan(p.z,p.x+.02)*1.9,p.y*.6+sd)).g; c=mix(vec3(.075,.05,.075),vec3(.24,.13,.10),st*(.35+.65*fract(sd*9.))); gR=.36+.2*st; gS=.06; gT=.16; gTT=vec3(1.2,.7,.4); gH=1.; n=normalize(n+(vec3(st,w.g,st)-.5)*.45); }
 else if(K==30){ c=fract(sd*5.)<.35?vec3(.92,.90,.90):fract(sd*5.)<.7?vec3(.16,.14,.20):vS*.8; gR=.5; float so=aa(p.y-.024); c=mix(c,vec3(.93,.91,.88),so); ink=aa(abs(p.y-.026)-.003)*.8*nr; ink=max(ink,step(.02,p.x)*step(p.x,.10)*aa(abs(fract(p.x*40.)-.5)-.13)*step(.055,p.y)*.7*nr); }
 else if(K==33){ c=vec3(.06,.06,.09); gR=.08; gS=.08; gC=1.; }
 else if(K==28||K==29){ c=vT; float de=step(.5,fract(sd*3.)); if(K==29){ c*=1.+de*.22*smoothstep(.05,.09,p.x)*smoothstep(.45,.7,p.y); ink=aa(abs(s-(.09+.066*sign(s-.09)))-.002)*step(abs(p.x),.02)*.6; ink=max(ink,aa(abs(p.y-.075)-.004)*.5); } c*=.93+.14*w.b*de; }
 else if(K==31){ c=mix(vT*1.3,vS.brg*.75,step(.4,fract(sd*11.))); gR=.62; ink=max(aa(abs(p.y-1.355+p.z*p.z*2.)-.004),aa(abs(p.y-1.165)-.003)*step(p.x,-.33))*.8; c*=.92+.16*w.b; }
 else { float pt=K==20||has(16.)?0.:fract(sd*13.); // shirt, sleeve or kurta: plain, striped, checked
  if(pt>.80) c=mix(c,mix(vec3(.96,.93,.90),vT,.25),step(.5,fract(p.y*17.))); else if(pt>.62){ float a=p.z+p.x; c*=1.-.22*step(.5,fract(p.y*22.))-.22*step(.5,fract(a*22.)); }
  if(has(16.)){ if(K==26){ if(p.x<0.){ vec2 q=vec2(p.z/.27+.5,1.-(p.y-1.09)/.27); if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){ vec4 t=texture2D(uHood,q); c=mix(c,t.rgb,t.a); } } else ink=aa(abs(max(abs(p.z)-.10+max(0.,p.y-1.0)*.5,abs(p.y-1.01)-.06))-.003)*.7; ink=max(ink,aa(abs(p.y-.945)-.003)*.6); } if(K==35) ink=aa(abs(p.y-1.47)-.004)*.5; }
  else if(K==26){ float fr=step(0.,p.x); ink=aa(abs(p.y-.918)-.003)*.6; if(pt<.80){ ink=max(ink,fr*aa(abs(p.z-.012)-.0022)*.7); ink=max(ink,fr*aa(length(vec2(p.z,(fract(p.y*11.)-.5)/11.))-.0055)*.8); } float cl=max(1.425-p.y,0.); c=mix(c,c*1.12+.03,step(1.43,p.y)); ink=max(ink,aa(abs(p.y-1.435+fr*s*.25)-.003)*.7);
   if(has(2.)){ float sb=fr>.5?max(abs(s-.108-(1.4-p.y)*.06)-.021,1.02-p.y):max(abs(s-.108)-.021,1.36-p.y); c=mix(c,vec3(.14,.12,.18),aa(sb)); ink=max(ink,aa(abs(sb)-.002)*.6); }
   if(sd>.35&&fr>.5){ float ly=max(abs(s-.004-max(0.,p.y-1.17)*.26)-.0065,1.165-p.y), cd=bx(vec2(p.z,p.y),vec2(0.,1.115),vec2(.030,.045)); c=mix(c,vec3(.12,.36,.78),aa(ly)); c=mix(c,vec3(.97,.96,.94),aa(cd)); c=mix(c,vec3(.35,.45,.75),aa(bx(vec2(p.z,p.y),vec2(-.010,1.120),vec2(.010,.014)))); ink=max(ink,aa(abs(cd)-.002)*.8); } }
  if(K==27) ink=aa(abs(p.y-1.180)-.003)*.6; if(K==32) ink=max(aa(abs(p.y-.53)-.004)*.6,step(0.,p.x)*0.); ink*=nr; }
 if(cloth){ gT=.10; gTT=vec3(1.1,.85,.7); gH=1.; float fo=smoothstep(.52,.70,z.a)-smoothstep(.40,.26,z.a); c*=1.+.13*fo; n=normalize(n+(vec3(z.r,z.a,z.g)-.5)*vec3(.55,.35,.55)); float dst=smoothstep(.34,.05,p.y)*.35*(.5+z.r)*uWear; c=mix(c,vec3(.62,.46,.38),dst); }
 float rim=1.-smoothstep(.10,.34,abs(dot(normalize(vN),normalize(cameraPosition-vW)))); ink=max(ink,rim*.60*(1.-smoothstep(16.,60.,D)));
 gl_FragColor=vec4(finish(c,n,ink,0.),1.); }`

// their shadow: the same moving body pressed flat along the sun's direction, blended with "keep the darker" so overlaps never double up
export const CAST_FRAG = `varying float vA; void main(){ float k=smoothstep(0.,.9,flood(vW,.5)), D=distance(vW,cameraPosition), sh=shadow(vW,vec3(0.,1.,0.),vec2(.5)); vec2 a=arr(vW); float wet=smoothstep(-.4,.4,2.3-a.y)*smoothstep(0.,1.5,uProg-a.x); 
#ifdef DISC
 gl_FragColor=vec4(mix(vec3(1.),mix(vec3(.55),vec3(.42,.27,.52),k),clamp(-vA,0.,1.)*.8*(1.-smoothstep(60.,170.,D))),1.); return;
#endif
 vec3 c=mix(vec3(.70,.69,.68),mix(vec3(.36,.19,.44),vec3(.60,.46,.86),wet),k); float s=sh*clamp(1.-.22*vA,0.,1.)*(1.-.75*uNight); gl_FragColor=vec4(mix(vec3(1.),c,s*(1.-smoothstep(60.,170.,D))),1.); }`

// auditorium chair: 40 cushion, 41 frame. Sits at the origin facing +x.
export function chair() {
  const m = new Mesh()
  m.up(
    [
      [0.03, 0.34, 0, 0.25, 0.235],
      [0.03, 0.37, 0, 0.275, 0.255],
      [0.03, 0.44, 0, 0.28, 0.26],
      [0.03, 0.49, 0, 0.25, 0.235],
    ],
    40,
    { m: 16, e: 5, ao: (i) => [0.4, 0.6, 0.9, 1][i] },
  )
  m.skin(
    [
      [-0.17, 0.42],
      [-0.2, 0.52],
      [-0.24, 0.78],
      [-0.29, 1.0],
      [-0.31, 1.06],
    ].map(([x, y], i) => {
      const w = [0.22, 0.25, 0.25, 0.23, 0.17][i],
        t = [0.05, 0.07, 0.07, 0.06, 0.03][i]
      return Array.from({ length: 16 }, (_, j) => {
        const a = (j / 16) * TAU
        return [x + sup(a, t, 3), y, sup(a - Math.PI / 2, w, 4)]
      })
    }),
    40,
    { ao: (i) => [0.5, 0.8, 1, 1, 1][i] },
  )
  for (const s of [-1, 1]) {
    m.along(
      [
        [-0.22, 0.62, 0.025, 0.03, 0.285 * s],
        [0.0, 0.64, 0.03, 0.035, 0.285 * s],
        [0.2, 0.62, 0.025, 0.03, 0.285 * s],
      ],
      41,
      { m: 8 },
    )
    m.up(
      [
        [-0.02, 0, 0.285 * s, 0.16, 0.018],
        [-0.02, 0.3, 0.285 * s, 0.07, 0.018],
        [-0.02, 0.61, 0.285 * s, 0.16, 0.018],
      ],
      41,
      { m: 8, e: 4, ao: (i) => [0.4, 0.7, 0.9][i] },
    )
  }
  return m.geo()
}
export const CHAIR_FRAG =
  FVARY +
  `void main(){ int K=int(vK+.5); vec3 n=normalize(vN),c=vC; float ink=0.; gA=vA; vec4 z=texture2D(uNoise,vP.zy*1.3+vC.rg*3.+vW.xz*.7); if(K==40){ gT=.55; gR=.92; c*=.88+.26*z.g; ink=aa(abs(abs(vP.z)-.17)-.003)*.35; } else if(K==42){ gT=.35; gR=.95; c*=.88+.24*z.g; } else { c=vec3(.17,.14,.20); gR=.4; } float D=distance(vW,cameraPosition), rim=1.-smoothstep(.12,.34,abs(dot(n,normalize(cameraPosition-vW)))); ink=max(ink,rim*.6*(1.-smoothstep(12.,30.,D)*.6)); gl_FragColor=vec4(finish(c,n,ink,0.),1.); }`
