// The three rooms. Local axes: x = into the room from the door, y = up, z = right. Metres. Stand-ins until there are photos.
import * as THREE from 'three'
import * as ACT from './actors.js'
import { signs } from './signs.js'
const V = (x, y, z) => new THREE.Vector3(x, y, z),
  hex = (h) => [(h >> 16) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255]
const K = {
  cream: hex(0xf7eedd),
  white: hex(0xfffaf0),
  warm: hex(0xf6c79a),
  ceil: hex(0xfdf8ee),
  grey: hex(0xa9a7b4),
  greyD: hex(0x85838f),
  desk: hex(0xc98548),
  wood: hex(0x9a5a34),
  slat: hex(0xe2b98a),
  floor: hex(0xdccfc6),
  carpet: hex(0x6a5f86),
  tube: [1, 0.98, 0.9],
  ink: hex(0x3a3346),
  red: hex(0xa8243f),
  plum: hex(0x54264f),
  dark: hex(0x3a2348),
  night: [0.17, 0.11, 0.4],
  glow: [0.62, 0.88, 0.95],
}

export async function makeRoom(kind, kit, U, events, rest) {
  const { Builder, mat, act, inst, lines, sit, VV, PV, HOOD } = kit,
    scene = new THREE.Scene(),
    panel = (...a) => kit.on(scene, () => kit.panel(...a)),
    b = new Builder(),
    D = {
      class: { L: 10, hz: 4.1, h: 3.4 },
      hall: { L: 21, hz: 6.4, h: 3.7 },
      old: { L: 19, hz: 6.4, h: 4.7 },
    }[kind],
    { L, hz, h } = D
  let arenaPanel
  const v3 = (...a) => ({ value: V(...a) }),
    scr = kind === 'class' ? V(9.5, 2, 0) : V(L - 0.6, kind === 'hall' ? 1.6 : 2.5, 0)
  const u = {
      uRA:
        kind === 'class' ? v3(1.0, 0.9, 0.84) : kind === 'hall' ? v3(1.13, 1.09, 1.06) : v3(0.66, 0.5, 0.6),
      uRS:
        kind === 'old' ? v3(1.15, 0.62, 0.85) : kind === 'hall' ? v3(0.16, 0.15, 0.2) : v3(0.05, 0.05, 0.05),
      uRP: { value: scr },
      uRB: { value: new THREE.Vector4(L, hz, h, 0) },
    },
    o = { def: { ROOM: 1 }, u },
    ao = { defines: { ROOM: 1 }, uniforms: { ...U, ...u } }
  const bx = (x, z, y, w, d, t, col, f = 0, q = {}) => {
      const i = b.f.length
      b.box(x, -z, y, w, d, t, col, q.a ?? 0, { w: 0.7, under: 1, ...q })
      if (f) b.f.fill(f, i)
    },
    wall = (Q, n, col, f = 0) =>
      b.face(
        Q.map((p) => V(...p)),
        V(...n),
        col,
        f,
      ),
    P = { iA: [], iB: [], iC: [], iS: [], iT: [], iK: [] },
    photos = [],
    slides = [],
    chairs = []
  const low = kind === 'hall' ? -0.96 : 0,
    side = (z, col, f, y0 = low, y1 = h, x0 = 0, x1 = L, i = 0) =>
      wall(
        [
          [x0, y0, z - Math.sign(z) * i],
          [x1, y0, z - Math.sign(z) * i],
          [x1, y1, z - Math.sign(z) * i],
          [x0, y1, z - Math.sign(z) * i],
        ],
        [0, 0, -Math.sign(z)],
        col,
        f,
      )
  b.at(0, 0)
  wall(
    [
      [0, h, -hz],
      [L, h, -hz],
      [L, h, hz],
      [0, h, hz],
    ],
    [0, -1, 0],
    kind === 'old' ? K.dark : K.ceil,
  )
  for (const z of [-hz, hz]) {
    side(z, kind === 'class' ? K.warm : kind === 'hall' ? K.cream : K.red)
    for (const y of [low, h]) b.line(V(0, y, z), V(L, y, z))
    b.line(V(L, low, z), V(L, h, z))
  }
  wall(
    [
      [L, low, -hz],
      [L, low, hz],
      [L, h, hz],
      [L, h, -hz],
    ],
    [-1, 0, 0],
    kind === 'class' ? K.cream : kind === 'hall' ? K.white : K.plum,
  )
  for (const y of [low, h]) b.line(V(L, y, -hz), V(L, y, hz))
  const speaker = (x, y, z, hd, pose, c) => sit(P, x, y, z, hd, pose, { c })
  if (kind === 'class') {
    wall(
      [
        [0, 0, -hz],
        [L, 0, -hz],
        [L, 0, hz],
        [0, 0, hz],
      ],
      [0, 1, 0],
      hex(0xd9a878),
      4,
    )
    for (const z of [-hz, hz]) side(z, hex(0xd98a5c), 0, 0, 1.05, 0, L, 0.02)
    for (const x of [2.2, 4.7, 7.2]) {
      bx(x, -hz + 0.03, 1.2, 1.7, 0.06, 1.6, K.white)
      bx(x, -hz + 0.06, 1.27, 1.56, 0.05, 1.46, K.night, 1)
      bx(x, -hz + 0.09, 1.27, 0.05, 0.05, 1.46, K.white)
      bx(x, -hz + 0.09, 1.95, 1.56, 0.05, 0.05, K.white)
    }
    for (const x of [2.6, 5.6, 8.2])
      for (const z of [-2, 2]) {
        bx(x, z, h - 0.16, 0.16, 1.9, 0.07, K.tube, 1)
        bx(x, z, h - 0.09, 0.24, 2, 0.08, K.white)
      }
    bx(9.92, 0, 0.95, 0.1, 6.3, 2.1, K.wood, 2)
    bx(9.7, 0, 0.86, 0.3, 6.3, 0.07, K.wood, 2)
    bx(9.1, 2.9, 0, 0.7, 1.3, 0.95, K.desk, 2)
    await rest()
    panel(signs.classroom(events), [9.86, 3.06], [9.86, -3.06], 1.0, 3.0, 0, 0.55, o)
    for (let r = 0; r < 4; r++)
      for (const s of [-1, 1]) {
        await rest()
        const x = 3.7 + r * 1.35,
          z = s * 2.1
        bx(x, z, 0.7, 0.52, 2.5, 0.06, K.desk, 2)
        for (const q of [-1.1, 1.1]) bx(x, z + q, 0, 0.42, 0.07, 0.7, K.wood, 2)
        bx(x + 0.22, z, 0.25, 0.04, 2.2, 0.45, K.desk, 2)
        bx(x - 0.72, z, 0.4, 0.32, 2.5, 0.06, K.desk, 2)
        for (const q of [-1.1, 1.1]) bx(x - 0.72, z + q, 0, 0.25, 0.06, 0.4, K.wood, 2)
        for (const q of [-0.78, 0.02, 0.8]) {
          if (((r * 5 + s * 3 + q * 10) | 0) % 4 === 1) continue
          speaker(x - 0.72, 0, z + q, 0.04 * q, 5, HOOD[Math.abs(r * 3 + s + ((q * 4) | 0)) % 6])
          bx(x + 0.02, z + q, 0.76, 0.24, 0.34, 0.02, K.greyD)
          wall(
            [
              [x + 0.13, 0.78, z + q - 0.17],
              [x + 0.13, 0.78, z + q + 0.17],
              [x + 0.19, 1.0, z + q + 0.17],
              [x + 0.19, 1.0, z + q - 0.17],
            ],
            [-1, 0.25, 0],
            K.glow,
            1,
          )
        }
      }
    speaker(9.0, 0, 1.3, Math.PI * 0.82, 6, HOOD[1])
  } else {
    const hall = kind === 'hall',
      fl = (x) => (hall ? -Math.min(6, Math.max(0, Math.floor((x - 2.6) / 1.2) + 1)) * 0.16 : 0)
    if (hall) {
      // stepped floor, grey aisle treads
      bx(1.3, 0, -0.5, 2.6, hz * 2, 0.5, K.carpet, 5, { w: 0 })
      for (let i = 0; i < 6; i++) {
        bx(3.2 + i * 1.2, 0, -1.4, 1.2, hz * 2, 1.4 - (i + 1) * 0.16, K.carpet, 5, { w: 0 })
        bx(2.66 + i * 1.2, 0, -i * 0.16 - 0.02, 0.14, 1.9, 0.03, hex(0xf0c23a))
        b.line(V(2.6 + i * 1.2, -i * 0.16, -hz), V(2.6 + i * 1.2, -i * 0.16, hz), 0.8)
      }
      wall(
        [
          [9.6, low, -hz],
          [L, low, -hz],
          [L, low, hz],
          [9.6, low, hz],
        ],
        [0, 1, 0],
        K.carpet,
        5,
      )
      for (const z of [-hz, hz]) {
        for (let i = 0; i < 6; i++) side(z, K.slat, 6, low + 0.9, h - 0.5, 0.8 + i * 2.5, 2.6 + i * 2.5, 0.05)
        side(z, K.wood, 2, low, low + 0.12, 0, L, 0.04)
      }
      for (let i = 0; i < 6; i++)
        for (const z of [-3.6, 0, 3.6]) {
          bx(2 + i * 2.9, z, h - 0.05, 1.5, 1.5, 0.06, K.tube, 1)
        }
      const S = 15.2
      bx(S + 2.9, 0, low, 5.8, hz * 2, 0.56, K.grey, 5)
      wall(
        [
          [S - 0.01, low, -hz],
          [S - 0.01, low, hz],
          [S - 0.01, low + 0.55, hz],
          [S - 0.01, low + 0.55, -hz],
        ],
        [-1, 0, 0],
        K.greyD,
        3,
      )
      for (const z of [0])
        for (let i = 0; i < 3; i++)
          bx(S - 0.18 - i * 0.34, z, low, 0.36, 3.6, 0.56 - (i + 1) * 0.14, hex(0xc4c2cc)) // grey steps up to the stage at the end of the hall
      // one screen in the middle, or the photos on the left and the slide next to them
      const screen = (canvas, z0, z1, y0, y1) =>
        panel(canvas, [L - 0.24, -z0], [L - 0.24, -z1], y0, y1, 0, 0.8, o)
      if (events.hallPhotos.length) {
        bx(L - 0.16, 0.48, 0.23, 0.1, 5.3, 3.04, K.ink)
        bx(L - 0.16, -4.33, 0.23, 0.1, 4.0, 3.04, K.ink)
        await rest()
        screen(signs.hall(events), -2.1, 3.06, 0.3, 3.2)
        for (const image of events.hallPhotos) photos.push(screen(signs.photo(image), -6.26, -2.4, 0.3, 3.2))
      } else {
        bx(L - 0.16, 0, 0.0, 0.1, 6.3, 3.5, K.ink)
        await rest()
        screen(signs.hall(events), -3.02, 3.02, 0.08, 3.42)
        side(-5, K.grey, 3, low + 0.56, h, L - 0.3, L, 0)
      }
      side(5, K.grey, 3, low + 0.56, h, L - 0.3, L, 0)
      wall(
        [
          [L - 0.1, low, 3.6],
          [L - 0.1, low, hz],
          [L - 0.1, h, hz],
          [L - 0.1, h, 3.6],
        ],
        [-1, 0, 0],
        K.grey,
        3,
      )
      wall(
        [
          [L - 0.1, low, -3.6],
          [L - 0.1, low, -hz],
          [L - 0.1, h, -hz],
          [L - 0.1, h, -3.6],
        ],
        [-1, 0, 0],
        K.grey,
        3,
      )
      speaker(16.9, low + 0.56, 3.0, Math.PI - 0.15, 2, HOOD[0])
    } else {
      wall(
        [
          [0, 0, -hz],
          [L, 0, -hz],
          [L, 0, hz],
          [0, 0, hz],
        ],
        [0, 1, 0],
        hex(0x6e3a56),
        5,
      )
      for (const z of [-hz, hz]) {
        side(z, K.wood, 2, 0, 1.5, 0, L, 0.05)
        b.line(V(0, 1.5, z - Math.sign(z) * 0.06), V(L, 1.5, z - Math.sign(z) * 0.06))
        for (let i = 0; i < 5; i++) {
          bx(1.8 + i * 3, z - Math.sign(z) * 0.12, 2.1, 0.34, 0.16, 0.7, [1, 0.8, 0.42], 1)
          bx(3.3 + i * 3, z - Math.sign(z) * 0.08, 0, 0.3, 0.2, h, K.plum)
        }
      }
      for (let i = 0; i < 5; i++)
        for (const z of [-3, 3]) bx(2 + i * 2.9, z, h - 0.06, 0.5, 2.2, 0.05, K.tube, 1)
      const S = 14
      bx(S + 2.5, 0, 0, 5, hz * 2, 0.85, K.desk, 2)
      wall(
        [
          [S - 0.01, 0, -hz],
          [S - 0.01, 0, hz],
          [S - 0.01, 0.8, hz],
          [S - 0.01, 0.8, -hz],
        ],
        [-1, 0, 0],
        K.wood,
        2,
      )
      bx(L - 0.06, 0, 1.05, 0.1, 6.3, 3.4, K.ink)
      await rest()
      arenaPanel = panel(signs.arena(events), [L - 0.14, 2.95], [L - 0.14, -2.95], 1.12, 4.4, 0, 0.95, o)
      for (const s of [-1, 1]) {
        wall(
          [
            [S + 2.2, 0.85, s * 3.4],
            [S + 2.2, 0.85, s * hz],
            [S + 2.2, h, s * hz],
            [S + 2.2, h, s * 3.4],
          ],
          [-1, 0, 0],
          K.red,
          3,
        )
      }
      wall(
        [
          [S + 2.1, h - 0.75, -hz],
          [S + 2.1, h - 0.75, hz],
          [S + 2.1, h, hz],
          [S + 2.1, h, -hz],
        ],
        [-1, 0, 0],
        K.red,
        3,
      )
      b.line(V(S + 2.08, h - 0.75, -hz), V(S + 2.08, h - 0.75, hz), 1.3)
      bx(S + 1, 3.6, 0.85, 0.5, 0.8, 1.15, K.wood, 2)
      speaker(S + 1.5, 0.85, 3.6, Math.PI, 0, HOOD[1])
    }
    const X = hall
      ? [...Array.from({ length: 6 }, (_, i) => 3.45 + i * 1.2), 10.7, 11.8, 12.9]
      : Array.from({ length: 9 }, (_, i) => 2.9 + i * 1.12)
    let seed = 5
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    for (let i = 0; i < 20; i++) rnd()
    for (const [r, x] of X.entries())
      for (const s of [-1, 1]) {
        await rest()
        for (let k = 0; k < 8; k++) {
          const z = s * (1.35 + k * 0.62),
            y = fl(x - 0.1)
          chairs.push([x, y, z])
          if (rnd() < (hall ? 0.3 : 0.24) && !(r < 2 && k < 3))
            speaker(x + 0.02, y + 0.02, z, 0, 5, HOOD[Math.floor(rnd() * 6)])
        }
      }
  }
  await rest()
  scene.add(new THREE.Mesh(b.mesh(null).geometry, mat('rstat', { ...o, def: { ROOM: 1, STATIC: 1 } })))
  const fans = []
  kit.on(scene, () => {
    lines(b, o)
    if (chairs.length) {
      const cm = act(VV, ACT.CHAIR_FRAG, ao)
      inst(ACT.chair(), cm, chairs.length, (q, i) => {
        q.position.set(...chairs[i])
        return kind === 'hall'
          ? [hex(0x2f56b8), hex(0x3a63c8), hex(0x2a4aa6)][i % 3]
          : [hex(0x7a2fa0), hex(0x6a2890), hex(0xe0682c)][(i * 7) % 5 === 1 ? 2 : i % 2]
      })
      if (kind === 'hall') {
        // podium wearing a grey cloth, and a draped table
        const m = new ACT.Mesh(),
          rows = (hx, hz2, H, n) =>
            Array.from({ length: 9 }, (_, i) => {
              const t = i / 8,
                y = H * (1 - t)
              return Array.from({ length: n }, (_, j) => {
                const a = (j / n) * 6.28318,
                  c = Math.cos(a),
                  s = Math.sin(a),
                  f = 1 + (0.02 + 0.07 * t) * Math.sin((a * n) / 5.0) * (i ? 1 : 0) + 0.05 * t
                return [
                  Math.sign(c) * Math.abs(c) ** 0.3 * hx * f,
                  y,
                  Math.sign(s) * Math.abs(s) ** 0.3 * hz2 * f,
                ]
              })
            })
        m.skin(rows(0.32, 0.46, 1.18, 90), 42, { ao: (i) => 1 - i * 0.05 })
        inst(m.geo(), cm, 1, (q) => {
          q.position.set(16.4, low + 0.56, 3.0)
          return K.grey
        })
        const t = new ACT.Mesh()
        t.skin(rows(0.4, 1.5, 0.8, 150), 42, { ao: (i) => 1 - i * 0.05 })
        inst(t.geo(), cm, 1, (q) => {
          q.position.set(17.2, low + 0.56, -3.6)
          return K.grey
        })
      }
    }
    if (kind === 'class')
      for (const [x, z] of [
        [4.2, -1.6],
        [7, 1.6],
      ]) {
        const m = new ACT.Mesh()
        m.up(
          [
            [0, -0.12, 0, 0.06, 0.06],
            [0, -0.08, 0, 0.13, 0.13],
            [0, 0.02, 0, 0.13, 0.13],
            [0, 0.06, 0, 0.03, 0.03],
            [0, 0.5, 0, 0.02, 0.02],
          ],
          41,
          { m: 10 },
        )
        for (let i = 0; i < 3; i++) {
          const a = i * 2.094,
            c = Math.cos(a),
            s = Math.sin(a),
            w = 0.09,
            p = (r, q, y) => [c * r - s * q, y, s * r + c * q]
          m.quad([p(0.1, -w, -0.02), p(0.1, w, 0.01), p(0.85, w, 0.01), p(0.85, -w, -0.02)], 41, [
            [0, 0],
            [0, 0],
            [0, 0],
            [0, 0],
          ])
        }
        const f = inst(m.geo(), act(VV, ACT.CHAIR_FRAG, ao), 1, () => K.wood)
        f.position.set(x, h - 0.55, z)
        fans.push(f)
      }
    const g = ACT.person(),
      n = P.iA.length / 4
    for (const k in P)
      g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(P[k]), P[k].length / n))
    g.instanceCount = n
    kit.add(new THREE.Mesh(g, act(PV, ACT.PPL_FRAG, ao)))
  })
  const back = new THREE.Group()
  {
    const f = new Builder(),
      [dw, dh] = { class: [2.1, 2.55], hall: [2.3, 2.7], old: [2.5, 2.6] }[kind],
      col = kind === 'class' ? K.warm : kind === 'hall' ? K.cream : K.red,
      y0 = low,
      w = (Q, n, c, z = 0) =>
        f.face(
          Q.map((p) => V(...p)),
          V(...n),
          c,
          z,
        ),
      box = (x, z, y, W, d, t, c, z2 = 0) => {
        const i = f.f.length
        f.box(x, -z, y, W, d, t, c, 0, { w: 0.7, under: 1 })
        if (z2) f.f.fill(z2, i)
      }
    f.at(0, 0)
    for (const s of [-1, 1]) {
      w(
        [
          [0, y0, (s * dw) / 2],
          [0, y0, s * hz],
          [0, h, s * hz],
          [0, h, (s * dw) / 2],
        ],
        [1, 0, 0],
        col,
      )
      f.line(V(0, y0, s * hz), V(0, h, s * hz))
      box(0.05, s * (dw / 2 + 0.06), 0, 0.12, 0.12, dh + 0.1, K.white)
      if (kind === 'class') box(0.05, s * 3, 1.2, 0.06, 1, 1.1, hex(0x3f7a5c))
      if (kind === 'old') {
        w(
          [
            [0.05, 0, s * (dw / 2 + 0.12)],
            [0.05, 0, s * hz],
            [0.05, 1.5, s * hz],
            [0.05, 1.5, s * (dw / 2 + 0.12)],
          ],
          [1, 0, 0],
          K.wood,
          2,
        )
      }
    }
    w(
      [
        [0, dh, -dw / 2],
        [0, dh, dw / 2],
        [0, h, dw / 2],
        [0, h, -dw / 2],
      ],
      [1, 0, 0],
      col,
    )
    box(0.05, 0, dh, 0.12, dw + 0.24, 0.12, K.white)
    box(0.08, 0, dh + 0.22, 0.08, 0.8, 0.26, hex(0x3fcf8a), 1)
    f.line(V(0, h, -hz), V(0, h, hz))
    kit.on(back, () => {
      back.add(new THREE.Mesh(f.mesh(null).geometry, mat('rstat', { ...o, def: { ROOM: 1, STATIC: 1 } })))
      lines(f, o)
    })
    back.visible = false
    scene.add(back)
  }
  const slide = (index) => slides.forEach((p, i) => (p.visible = i === index))
  slide(0)
  return {
    scene,
    back,
    slides,
    slide,
    o,
    door: { class: [2.1, 2.55], hall: [2.3, 2.7], old: [2.5, 2.6] }[kind],
    D,
    setArenaEvent(event) {
      if (!arenaPanel) return
      const texture = arenaPanel.material.uniforms.uMap.value
      texture.image = signs.arena({ next: event })
      texture.needsUpdate = true
    },
    tick(T) {
      fans.forEach((f) => (f.rotation.y = T * 4.2))
      photos.forEach((p, i) => (p.visible = i === Math.floor(T / 5) % photos.length)) // five seconds each
    },
  }
}
