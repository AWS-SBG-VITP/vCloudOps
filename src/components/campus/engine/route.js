// The guided tour: where the doors are and the way the camera goes. T is the tour clock in seconds.
import * as THREE from 'three'
export const DUR = 76
const V = (x, y, z) => new THREE.Vector3(x, y, z)
export function curve(K) {
  const n = K.length,
    d = [],
    m = []
  for (let i = 0; i < n - 1; i++) d[i] = (K[i + 1][1] - K[i][1]) / (K[i + 1][0] - K[i][0])
  for (let i = 0; i < n; i++)
    m[i] =
      i === 0 ? d[0] : i === n - 1 ? 0 : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i])
  return (t) => {
    if (t <= K[0][0]) return K[0][1]
    if (t >= K[n - 1][0]) return K[n - 1][1]
    let i = 0
    while (t > K[i + 1][0]) i++
    const h = K[i + 1][0] - K[i][0],
      s = (t - K[i][0]) / h,
      a = s * s,
      b = a * s
    return (
      (2 * b - 3 * a + 1) * K[i][1] +
      (b - 2 * a + s) * h * m[i] +
      (3 * a - 2 * b) * K[i + 1][1] +
      (b - a) * h * m[i + 1]
    )
  }
}

// ---------- doors: where each room touches the campus ----------
const door = (e, y, n, fe, fn, w, h) => {
  const M = new THREE.Matrix4().makeRotationY(Math.atan2(fn, fe)).setPosition(e, y, -n)
  return { M, I: M.clone().invert(), w, h, e, y, n }
}
export const DOOR = {
  class: door(-26.3 + 0.0171, 3.5, 83.84 - 0.13, -0.1427, 0.9898, 2.1, 2.55),
  hall: door(-10.56, 1.5, 35.6, 1, 0, 2.3, 2.7),
  old: door(12.6, 0.3, 67.31, -0.1334, 0.9911, 2.5, 2.9),
}
export const inR = (r, p) => V(...p).applyMatrix4(DOOR[r].M)

// ---------- camera: [time, position, look-at, fov, phone overrides]; o = campus [east, up, north], i = inside a room ----------
const o = (T, p, l, f, ph) => ({
    T,
    p: V(p[0], p[1], -p[2]),
    l: V(l[0], l[1], -l[2]),
    f,
    ph: ph && { p: ph.p && V(ph.p[0], ph.p[1], -ph.p[2]), l: ph.l && V(ph.l[0], ph.l[1], -ph.l[2]), f: ph.f },
  }),
  i = (T, r, p, l, f, ph) => ({
    T,
    p: inR(r, p),
    l: inR(r, l),
    f,
    ph: ph && { p: ph.p && inR(r, ph.p), l: ph.l && inR(r, ph.l), f: ph.f },
  })
const KEYS = [
  o(2.4, [-120, 175, -170], [-14, 0, 30], 44),
  o(4.4, [-105, 120, -120], [-14, 0, 34], 44),
  o(6.4, [-72, 52, -30], [-8, 4, 44], 48),
  o(8.2, [-40, 14, 34], [2, 6, 47], 54),
  o(9.6, [-34.6, 2.6, 62.5], [6, 8, 40], 60, { l: [-3.7, 7, 40.9], f: 74 }),
  o(11.6, [-34.4, 1.36, 64.2], [2, 20.4, 37.5], 62, { l: [-1.6, 23, 38.8], f: 80 }),
  o(20.4, [-33.7, 1.34, 63.8], [2, 20.8, 37.4], 61, { l: [-1.7, 24, 38.7], f: 80 }),
  o(22.2, [-28.6, 5.6, 71], [-26.4, 5.2, 84], 60),
  i(23.3, 'class', [-1.6, 1.62, 0], [8, 1.6, 0], 60),
  i(24.5, 'class', [1.7, 1.75, 0], [9.6, 1.62, 0], 60),
  i(29.4, 'class', [2.6, 1.8, 0], [9.6, 1.72, 0], 58),
  i(30.7, 'class', [-1.9, 1.65, 0], [8, 1.6, 0], 60),
  o(32.2, [-23, 6.6, 66], [-10, 3.4, 36], 58),
  o(33.7, [-18.2, 3.2, 46.5], [-9.6, 2.5, 36.6], 54),
  o(35.3, [-17.8, 2.9, 43.8], [-10.6, 2.75, 36.2], 53, { l: [-11.3, 2.9, 36] }),
  o(36.7, [-15.6, 2.9, 36.6], [-10.5, 3.0, 35.6], 60),
  i(37.8, 'hall', [-1.5, 1.62, 0], [9, 1.0, 0], 62),
  i(39, 'hall', [1.5, 1.72, 0], [15, 0.35, 0], 62),
  i(43.7, 'hall', [6.2, 1.12, 0], [16.5, 0.55, 0], 58, { p: [2.3, 1.6, 0] }), // phones: both screens stay in view
  i(45.2, 'hall', [-2.6, 1.75, 0], [9, 1.2, 0], 62),
  o(46.8, [-17.5, 7, 46], [6, 4.4, 62], 58),
  o(48.3, [8.2, 3.2, 57], [12.4, 2.6, 67.3], 58),
  i(49.4, 'old', [-1.6, 1.7, 0], [9, 1.7, 0], 60),
  i(50.6, 'old', [1.4, 1.8, 0], [16, 2.0, 0], 60, { l: [16, -3.4, 0] }), // phones: the stage is above the card
  i(54.6, 'old', [2.8, 1.85, 0], [16, 2.15, 0], 58, { l: [16, -2.5, 0] }),
  i(56, 'old', [-2.4, 1.8, 0], [9, 1.7, 0], 60),
  o(57.6, [11, 6.5, 54], [14.6, 4.4, 67], 58),
  o(59.2, [11.5, 6.2, 43], [22, 3, 49.6], 58),
  o(60.8, [23.3, 2.4, 40.6], [23.6, 2.55, 49.4], 56, { p: [23.8, 2.5, 39.2], l: [23.8, 2.2, 49.4] }),
  o(65, [23.6, 2.3, 41.2], [23.8, 2.5, 49.4], 55, { p: [23.9, 2.5, 39.8], l: [23.9, 2.2, 49.4] }),
  o(66.5, [17, 31, 41.5], [10, 2, 66], 52),
  o(67.8, [-6, 66, -6], [-4, 0, 48], 47),
  o(69, [-24, 104, -66], [-10, 0, 46], 44, { p: [-24, 128, -92], f: 50 }),
  o(DUR, [-20, 108, -70], [-10, 0, 46], 44, { p: [-20, 132, -96], f: 50 }),
]
export const makeTrack = (PH) => {
  const A = [[], [], [], [], [], []]
  let py = 0
  KEYS.forEach((q, j) => {
    const p = (PH && q.ph?.p) || q.p,
      l = (PH && q.ph?.l) || q.l,
      d = l.clone().sub(p)
    let y = Math.atan2(d.x, -d.z)
    if (j) {
      while (y - py > Math.PI) y -= 2 * Math.PI
      while (y - py < -Math.PI) y += 2 * Math.PI
    }
    py = y
    const f = PH
      ? q.ph?.f || Math.min(80, (Math.atan(Math.tan((q.f * Math.PI) / 360) * 1.42) * 360) / Math.PI)
      : q.f
    ;[p.x, p.y, p.z, y, Math.atan2(d.y, Math.hypot(d.x, d.z)), f].forEach((v, a) => A[a].push([q.T, v]))
  })
  return A.map(curve)
}
