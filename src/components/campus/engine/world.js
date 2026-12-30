// VIT Pune campus, sketch -> painted. Map data (c) OpenStreetMap contributors, ODbL.
// Coordinates in the data are metres [east, north]; three.js uses z = -north.
import * as THREE from 'three'
import * as ACT from './actors.js'
import { LOGO, signs } from './signs.js'
THREE.ColorManagement.enabled = false

let seed = 7
const R = () => {
  seed |= 0
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const rr = (a, b) => a + (b - a) * R()
const pick = (a) => a[Math.floor(R() * a.length)]
const hex = (h) => [(h >> 16) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255]
const cv = (w, h) => {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  // drawn by the processor: the graphics card is busy playing the landing clip
  return [c, c.getContext('2d', { willReadFrequently: true })]
}
const tex = (c, rep) => {
  const t = new THREE.CanvasTexture(c)
  t.flipY = false
  t.anisotropy = 4
  if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}

// ---------- textures ----------
async function noiseTex(rest) {
  const N = 256,
    d = new Uint8Array(N * N * 4)
  const lat = (p) => {
    const a = Array.from({ length: p * p }, R)
    return (x, y) => {
      x *= p
      y *= p
      const i = Math.floor(x),
        j = Math.floor(y),
        s = (t) => t * t * (3 - 2 * t),
        f = s(x - i),
        g = s(y - j),
        q = (a1, b1) => a[(b1 % p) * p + (a1 % p)]
      return (
        (q(i, j) * (1 - f) + q(i + 1, j) * f) * (1 - g) + (q(i, j + 1) * (1 - f) + q(i + 1, j + 1) * f) * g
      )
    }
  }
  const A = [4, 8, 16, 32].map(lat),
    B = [6, 12, 24, 48].map(lat),
    S = lat(64)
  const [, x] = cv(N, N)
  x.fillStyle = '#808080'
  x.fillRect(0, 0, N, N) // brush strokes
  for (let i = 0; i < 1500; i++) {
    await rest()
    const g = rr(40, 215) | 0,
      px = rr(0, N),
      py = rr(0, N),
      L = rr(12, 34),
      a = rr(-0.5, 0.5) + 0.5
    x.strokeStyle = `rgba(${g},${g},${g},.5)`
    x.lineWidth = rr(2, 6)
    for (const ox of [-N, 0, N])
      for (const oy of [-N, 0, N]) {
        x.beginPath()
        x.moveTo(px + ox, py + oy)
        x.lineTo(px + ox + Math.cos(a) * L, py + oy + Math.sin(a) * L)
        x.stroke()
      }
  }
  const br = x.getImageData(0, 0, N, N).data
  const f = (o, u, v) => o[0](u, v) * 0.5 + o[1](u, v) * 0.27 + o[2](u, v) * 0.15 + o[3](u, v) * 0.08
  for (let j = 0; j < N; j++) {
    await rest()
    for (let i = 0; i < N; i++) {
      const k = (j * N + i) * 4,
        u = i / N,
        v = j / N,
        c1 = (t) => Math.max(0, Math.min(1, (t - 0.5) * 1.7 + 0.5)) * 255
      d[k] = c1(f(A, u, v))
      d[k + 1] = br[k]
      d[k + 2] = S(u, v) * 255
      d[k + 3] = c1(f(B, u, v))
    }
  }
  const t = new THREE.DataTexture(d, N, N)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.minFilter = THREE.LinearMipmapLinearFilter
  t.magFilter = THREE.LinearFilter
  t.generateMipmaps = true
  t.needsUpdate = true
  return t
}
async function paperTex(rest) {
  // crumpled paper: random facets at two scales
  const W = 960,
    H = 540,
    d = new Uint8Array(W * H * 4),
    L = [
      [22, 0.55],
      [70, 0.45],
    ].map(([n, w]) => [
      Array.from({ length: n }, () => [rr(-60, W + 60), rr(-60, H + 60), rr(-1, 1), rr(-1, 1), rr(-1, 1)]),
      w,
    ])
  for (let j = 0; j < H; j++) {
    await rest()
    for (let i = 0; i < W; i++) {
      let v = 0
      for (const [P, w] of L) {
        let a = 1e9,
          b = 1e9,
          p = null,
          q = null
        for (const s of P) {
          const D = (s[0] - i) ** 2 + (s[1] - j) ** 2
          if (D < a) {
            b = a
            q = p
            a = D
            p = s
          } else if (D < b) {
            b = D
            q = s
          }
        }
        const e = Math.sqrt(b) - Math.sqrt(a),
          sh = (s) => s[2] * 0.5 + ((i - s[0]) * s[3] + (j - s[1]) * s[4]) / 260,
          m = Math.min(1, e / 46) * 0.5 + 0.5
        v += w * (sh(p) * m + (q ? sh(q) * (1 - m) : 0) + (e < 2.2 ? 0.35 : 0))
      }
      const k = (j * W + i) * 4,
        g = Math.max(0, Math.min(255, 128 + v * 62 + rr(-5, 5)))
      d[k] = d[k + 1] = d[k + 2] = g
      d[k + 3] = 255
    }
  }
  const t = new THREE.DataTexture(d, W, H)
  t.minFilter = t.magFilter = THREE.LinearFilter
  t.needsUpdate = true
  return t
}
function leafTex() {
  // r = tone, g = ink
  const [c, x] = cv(256, 256)
  for (let i = 0; i < 120; i++) {
    const a = rr(0, 6.28),
      r = Math.sqrt(R()) * 104 * (1 - i / 300),
      s = rr(8, 14),
      t = (80 + i * 1.25) | 0
    x.save()
    x.translate(128 + Math.cos(a) * r, 128 + Math.sin(a) * r)
    x.rotate(rr(0, 6.28))
    x.beginPath()
    x.ellipse(0, 0, s, s * 0.55, 0, 0, 6.3)
    x.fillStyle = `rgb(${t},0,0)`
    x.fill()
    x.lineWidth = 1.7
    x.strokeStyle = `rgb(${t},255,0)`
    x.stroke()
    x.restore()
  }
  return tex(c)
}
function frondTex() {
  const [c, x] = cv(256, 128)
  x.lineCap = 'round'
  for (const [w, g] of [
    [11, 255],
    [7, 0],
  ])
    for (let i = 0; i < 30; i++) {
      const u = 8 + i * 8,
        l = 56 * Math.sin(Math.PI * Math.min(1, (i + 5) / 34)) + 4
      for (const s of [-1, 1]) {
        x.beginPath()
        x.moveTo(u, 64)
        x.quadraticCurveTo(u + 14, 64 + s * l * 0.5, u + 22, 64 + s * l)
        x.lineWidth = w
        x.strokeStyle = `rgb(${130 + ((i * 37) % 60)},${g},0)`
        x.stroke()
      }
    }
  x.fillStyle = 'rgb(210,0,0)'
  x.fillRect(0, 60, 250, 8)
  return tex(c)
}
// ---------- graffiti (own lettering, not Mood Indigo's) ----------
function graff(x, W, H, text, cx, cy, size, pal, tilt = -0.05) {
  x.save()
  x.translate(cx, cy)
  x.rotate(tilt)
  x.font = `${size}px Bangers`
  x.textBaseline = 'middle'
  x.lineJoin = 'round'
  const L = [...text],
    w = L.map((l) => x.measureText(l).width * 0.93),
    tot = w.reduce((a, b) => a + b, 0)
  let px = -tot / 2
  const G = L.map((l, i) => {
    const g = { l, x: px + w[i] / 2, y: rr(-0.05, 0.05) * size, r: rr(-0.1, 0.1), s: rr(0.96, 1.16) }
    px += w[i]
    return g
  })
  const each = (f) =>
      G.forEach((g, i) => {
        x.save()
        x.translate(g.x, g.y)
        x.rotate(g.r)
        x.scale(g.s, g.s)
        x.textAlign = 'center'
        f(g, i)
        x.restore()
      }),
    D = size * 0.16
  x.lineWidth = size * 0.2
  x.strokeStyle = '#08030c'
  for (let k = D; k >= 0; k -= 3) each((g) => x.strokeText(g.l, k, k))
  x.lineWidth = size * 0.11
  x.strokeStyle = pal[2]
  for (let k = D; k > 0; k -= 2) each((g) => x.strokeText(g.l, k, k))
  G.forEach((g) => {
    for (let k = 0; k < 2; k++)
      if (R() < 0.7) {
        const dx = g.x + rr(-0.2, 0.25) * size,
          l = rr(0.2, 0.62) * size,
          ww = rr(0.03, 0.055) * size
        x.fillStyle = pal[2]
        x.beginPath()
        x.roundRect(dx, size * 0.3, ww, l, ww / 2)
        x.fill()
      }
  })
  x.lineWidth = size * 0.07
  x.strokeStyle = '#08030c'
  each((g) => x.strokeText(g.l, 0, 0))
  const gr = x.createLinearGradient(0, -size * 0.45, 0, size * 0.45)
  gr.addColorStop(0, pal[0])
  gr.addColorStop(1, pal[1])
  x.fillStyle = gr
  each((g) => x.fillText(g.l, 0, 0))
  const [h, y] = cv(tot * 1.3, size * 1.6)
  y.translate(h.width / 2, h.height / 2)
  y.font = x.font
  y.textBaseline = 'middle'
  y.fillStyle = pal[2] // halftone
  G.forEach((g) => {
    y.save()
    y.translate(g.x, g.y)
    y.rotate(g.r)
    y.scale(g.s, g.s)
    y.textAlign = 'center'
    y.fillText(g.l, 0, 0)
    y.restore()
  })
  y.globalCompositeOperation = 'source-in'
  const [m, z] = cv(h.width, h.height),
    st = size * 0.055
  z.fillStyle = pal[2]
  for (let j = 0; j * st < h.height; j++)
    for (let i = 0; i * st < h.width; i++) {
      const q = Math.max(0, ((j * st) / h.height - 0.46) * 1.25) * st
      if (q > 0.5) {
        z.beginPath()
        z.arc((i + (j % 2) / 2) * st, j * st, q, 0, 6.3)
        z.fill()
      }
    }
  y.setTransform(1, 0, 0, 1, 0, 0)
  y.drawImage(m, 0, 0)
  x.globalAlpha = 0.8
  x.drawImage(h, -h.width / 2, -h.height / 2)
  x.globalAlpha = 1
  x.strokeStyle = 'rgba(255,255,255,.85)'
  x.lineWidth = size * 0.025
  x.lineCap = 'round'
  G.forEach((g) => {
    x.beginPath()
    x.moveTo(g.x - size * 0.13, g.y - size * 0.3)
    x.lineTo(g.x - size * 0.02, g.y - size * 0.34)
    x.stroke()
  })
  x.restore()
}
function splash(x, cx, cy, rx, ry, col, n = 26) {
  x.fillStyle = col
  x.beginPath()
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * 6.283,
      k = (i % n) % 2 ? rr(0.93, 1.06) : rr(0.74, 0.9)
    x.lineTo(cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k)
  }
  x.fill()
  for (let i = 0; i < 20; i++) {
    const a = rr(0, 6.28),
      k = rr(1, 1.2)
    x.beginPath()
    x.arc(cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k, rr(3, 13), 0, 6.3)
    x.fill()
  }
}
function swirl(x, cx, cy, r, cols) {
  x.lineCap = 'round'
  cols.forEach((c, i) => {
    x.strokeStyle = c
    for (let a = 0; a < 15; a += 0.12) {
      const q = r * (1 - a / 16),
        w = a + i * 2.1
      x.lineWidth = q * 0.2 + 2
      x.beginPath()
      x.moveTo(cx + Math.cos(w) * q * 1.7, cy + Math.sin(w) * q)
      x.lineTo(cx + Math.cos(w + 0.16) * q * 1.69, cy + Math.sin(w + 0.16) * q * 0.99)
      x.stroke()
    }
  })
}

const PAL = [
  ['#ffe14d', '#ff8a1f', '#c21a78'],
  ['#ffffff', '#c9b0ff', '#5b22c9'],
  ['#7de8ff', '#2aa3f0', '#3a1a9a'],
  ['#ffd0f0', '#ff5fa8', '#6b1a8a'],
]
const murals = {
  arena() {
    const [c, x] = cv(2048, 900)
    splash(x, 1024, 450, 980, 420, '#7a2fd6', 40)
    swirl(x, 1024, 440, 420, ['#c9a5ff', '#ff5fa8', '#37b6f0'])
    graff(x, 0, 0, 'VIT PUNE', 1010, 440, 440, PAL[0])
    return c
  },
  build() {
    const [c, x] = cv(900, 1300)
    splash(x, 450, 640, 420, 620, '#ff7a2e', 30)
    swirl(x, 450, 345, 330, ['#ffd24d', '#d61f7a'])
    x.fillStyle = '#08030c'
    x.beginPath()
    x.roundRect(172, 72, 556, 556, 62)
    x.fill()
    x.fillStyle = '#161d26'
    x.beginPath()
    x.roundRect(190, 90, 520, 520, 48)
    x.fill()
    x.save()
    x.translate(252, 152)
    x.scale(44, 44)
    x.fillStyle = '#42b4ff'
    x.fill(new Path2D(LOGO), 'evenodd')
    x.restore()
    graff(x, 0, 0, 'AWS SBG', 440, 800, 235, PAL[2], -0.04)
    graff(x, 0, 0, 'VIT PUNE', 450, 1050, 235, PAL[0], 0.03)
    return c
  },
  hello() {
    const [c, x] = cv(1024, 1024)
    splash(x, 512, 512, 480, 470, '#e0307c', 30)
    graff(x, 0, 0, 'HELLO', 500, 380, 330, PAL[0])
    graff(x, 0, 0, 'WORLD', 520, 690, 300, PAL[2], 0.03)
    return c
  },
  vi() {
    const [c, x] = cv(1024, 1178)
    x.fillStyle = '#ece6da'
    x.fillRect(0, 0, 1024, 1178)
    x.strokeStyle = '#b9b0a6'
    x.lineWidth = 3
    for (let i = 1; i < 7; i++) {
      x.beginPath()
      x.moveTo(i * 150, 0)
      x.lineTo(i * 150, 1178)
      x.stroke()
    }
    x.save()
    x.beginPath()
    x.moveTo(640, 0)
    x.lineTo(1024, 0)
    x.lineTo(1024, 1178)
    x.lineTo(270, 1178)
    x.lineTo(810, 250)
    x.closePath()
    x.fillStyle = '#2f5f97'
    x.fill()
    x.clip()
    x.lineWidth = 7
    for (let i = 0; i < 90; i++) {
      x.strokeStyle = i % 2 ? '#1d3f6e' : '#4a80bd'
      x.beginPath()
      x.moveTo(270 + i * 9, 0)
      x.lineTo(270 + i * 9, 1178)
      x.stroke()
    }
    x.beginPath()
    x.moveTo(640, 0)
    x.lineTo(1024, 0)
    x.lineTo(1024, 460)
    x.closePath()
    x.fillStyle = '#2f5f97'
    x.fill()
    x.clip()
    for (let i = -60; i < 60; i++) {
      x.strokeStyle = i % 2 ? '#1d3f6e' : '#4a80bd'
      x.beginPath()
      x.moveTo(500, i * 22 - 300)
      x.lineTo(1100, i * 22 + 420)
      x.stroke()
    }
    x.restore()
    x.fillStyle = '#1450b4'
    x.beginPath()
    x.moveTo(372, 200)
    x.lineTo(462, 330)
    x.lineTo(560, 590)
    x.lineTo(536, 640)
    x.closePath()
    x.fill()
    x.beginPath()
    x.moveTo(548, 640)
    x.lineTo(590, 480)
    x.lineTo(618, 440)
    x.lineTo(618, 520)
    x.lineTo(575, 640)
    x.closePath()
    x.fill()
    x.fillStyle = '#e0392f'
    x.beginPath()
    x.arc(628, 412, 24, 0, 6.3)
    x.fill()
    x.fillStyle = '#1450b4'
    x.font = '700 46px "Space Grotesk"'
    x.textAlign = 'right'
    x.fillText('VISHWAKARMA', 512, 575)
    x.fillText('INSTITUTES', 512, 625)
    x.fillText('VI', 590, 690)
    return c
  },
  plate(a, d) {
    const [c, x] = cv(1024, 372)
    x.fillStyle = '#1d4fb0'
    x.fillRect(0, 0, 1024, 210)
    x.fillRect(300, 236, 424, 136)
    x.fillStyle = '#fff'
    x.textAlign = 'center'
    x.textBaseline = 'middle'
    x.font = '700 104px "Space Grotesk"'
    x.fillText(a, 512, 110, 960)
    x.font = '700 78px "Space Grotesk"'
    x.fillText(d, 512, 308, 390)
    return c
  },
  fruit() {
    const [c, x] = cv(1600, 298),
      g = x.createLinearGradient(0, 0, 0, 298)
    g.addColorStop(0, '#ff9a3d')
    g.addColorStop(1, '#f2456b')
    x.fillStyle = g
    x.fillRect(0, 0, 1600, 298)
    x.strokeStyle = '#ffe14d'
    x.lineWidth = 12
    x.strokeRect(12, 12, 1576, 274)
    x.textAlign = 'center'
    x.textBaseline = 'middle'
    x.font = '190px Bangers'
    x.lineJoin = 'round'
    x.strokeStyle = '#4a0f3a'
    x.lineWidth = 26
    x.strokeText('FRUIT CANTEEN', 800, 130)
    x.fillStyle = '#fff'
    x.fillText('FRUIT CANTEEN', 800, 126)
    x.font = '700 40px "JetBrains Mono"'
    x.fillStyle = '#fff3c4'
    x.fillText('FRUIT DISHES  •  SNACKS & LUNCH  •  JUICE', 800, 246)
    return c
  },
  food() {
    const [c, x] = cv(2600, 200)
    x.fillStyle = '#17756f'
    x.fillRect(0, 0, 2600, 200)
    for (let i = 0; i < 26; i++) {
      const X = 50 + i * 100,
        k = i % 5
      x.lineWidth = 6
      x.strokeStyle = '#0c2f3a'
      x.fillStyle = ['#ffb02e', '#f2456b', '#9bd14b', '#ff7a35', '#b56bd6'][k]
      x.beginPath()
      if (k === 2) x.arc(X, 80, 46, 0, Math.PI)
      else x.arc(X, 104, 38, 0, 6.3)
      x.closePath()
      x.fill()
      x.stroke()
      x.strokeStyle = '#fff3c4'
      x.beginPath()
      x.arc(X, k === 2 ? 88 : 104, 24, 0.3, 1.7)
      x.stroke()
      x.fillStyle = '#9bd14b'
      x.beginPath()
      x.ellipse(X + 12, 60, 16, 7, -0.5, 0, 6.3)
      if (k !== 2) x.fill()
    }
    return c
  },
  sign() {
    const [c, x] = cv(512, 96)
    x.fillStyle = '#b3263e'
    x.fillRect(0, 0, 512, 96)
    x.lineWidth = 6
    x.strokeStyle = '#000'
    x.strokeRect(3, 3, 506, 90)
    x.fillStyle = '#ffe9d6'
    x.font = '700 58px "Space Grotesk"'
    x.textAlign = 'center'
    x.textBaseline = 'middle'
    x.fillText('SHARAD ARENA', 256, 51)
    return c
  },
}

// ---------- shaders ----------
const asset = async (name) => {
  const r = await fetch('/campus/' + name)
  if (!r.ok) throw new Error('campus/' + name + ': ' + r.status)
  return r.arrayBuffer()
}
// Building the campus is heavy, and the landing clip plays meanwhile. Awaiting this between the steps
// hands the browser back after about 12 ms of work, and stops the work when the visitor leaves.
export function makeRest(signal) {
  let since = performance.now()
  const yieldNow = globalThis.scheduler?.yield
    ? () => scheduler.yield()
    : () => new Promise((r) => setTimeout(r))
  return async () => {
    signal.throwIfAborted()
    if (performance.now() - since < 12) return
    await yieldNow()
    signal.throwIfAborted()
    since = performance.now()
  }
}
const COMMON = /* glsl */ `
uniform sampler2D uArr,uNoise,uPaper,uMap,uInk; uniform highp sampler2D uShadow; uniform mat4 uShadowM; uniform vec3 uSun; uniform float uProg,uTime,uSky,uGrow,uGlow; uniform vec2 uRes;
varying vec3 vW,vN,vC; varying vec2 vUv; varying float vF; float gK=0.,gR=.82,gM=0.,gS=.04,gT=0.;
const vec3 PAPER=vec3(.955,.94,.905), INK=vec3(.15,.135,.19), PLUM=vec3(.15,.045,.21);
vec2 arr(vec3 w){vec2 a=texture2D(uArr,w.xz/400.+.5).rg; float o=max(0.,max(abs(w.x),abs(w.z))-196.); a.x+=o*1.5; a.y+=o; return a;}
float flood(vec3 w,float n){return uProg-arr(w).x-14.-w.y*.8+(n-.5)*26.;}
float shadow(vec3 w,vec3 n,vec2 j){vec3 p=(uShadowM*vec4(w+n*.4,1.)).xyz; if(p.x<.01||p.y<.01||p.x>.99||p.y>.99) return 1.;
 p.xy+=(j-.5)*.0022; float s=0.; const float e=.00045; s+=step(p.z-.0012,texture2D(uShadow,p.xy+vec2(e,e)).r); s+=step(p.z-.0012,texture2D(uShadow,p.xy+vec2(-e,e)).r); s+=step(p.z-.0012,texture2D(uShadow,p.xy+vec2(e,-e)).r); s+=step(p.z-.0012,texture2D(uShadow,p.xy-vec2(e,e)).r); return s*.25;}
vec3 paperAt(){return PAPER*(.70+.60*texture2D(uPaper,gl_FragCoord.xy/uRes).r);}
vec3 lilac(float n){return mix(vec3(.50,.20,.98),mix(vec3(.80,.66,1.),vec3(.97,.93,1.),smoothstep(.5,.72,n)),smoothstep(.26,.5,n));}
vec3 skyEnv(vec3 d,float r){ float e=d.y; vec3 P=mix(vec3(1.,.82,.44),vec3(1.,.60,.29),smoothstep(-.02,.15,e)); P=mix(P,vec3(.96,.44,.38),smoothstep(.13,.40,e)); P=mix(P,vec3(.60,.25,.55),smoothstep(.36,.80,e));
 if(r<.4){ float c=texture2D(uNoise,d.xz/(abs(d.y)+.35)*.16).r; P=mix(P,vec3(1.,.84,.62),smoothstep(.54,.60,c)*.7*(1.-r*2.)); }
 P=mix(vec3(.40,.20,.30),P,smoothstep(-.10-.5*r,.03+.5*r,e)); return P+vec3(1.,.74,.40)*pow(max(dot(d,uSun),0.),mix(260.,5.,sqrt(r)))*mix(2.2,.22,sqrt(r)); }
vec3 pbr(vec3 base,vec3 n,float lit,float br){ vec3 V=normalize(cameraPosition-vW),H=normalize(V+uSun); float nl=max(dot(n,uSun),0.),nv=max(dot(n,V),.04),nh=max(dot(n,H),0.),vh=max(dot(V,H),0.),a=max(gR*gR,.012),q=nh*nh*(a*a-1.)+1.;
 float D=a*a/(3.1416*q*q),G=.5/max(mix(2.*nl*nv,nl+nv,a),.02); vec3 F0=mix(vec3(gS),base,gM),F=F0+(1.-F0)*pow(1.-vh,5.); vec3 sp=min(D*G*F*nl,vec3(2.5))*vec3(3.,2.2,1.4)*lit*(.65+.7*br);
 vec4 k=gR*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04); float x=min(k.x*k.x,exp2(-9.28*nv))*k.x+k.y; vec2 ab=vec2(-1.04,1.04)*x+k.zw; return sp+skyEnv(reflect(-V,n),gR)*(F0*ab.x+ab.y)*(.45+.55*lit); }
float schlick(float c,float f0){ return f0+(1.-f0)*pow(1.-clamp(c,0.,1.),5.); }
float gG=0.,gW=0.,gA=1.,gC=0.,gH=0.; vec3 gTT=vec3(1.18,.92,.42); uniform float uGold,uWear; uniform sampler2D uAO;
vec3 aerial(vec3 c,float dens,float lit){ vec3 v=vW-cameraPosition; float d=length(v), s=.5+.5*dot(normalize(v.xz+1e-4),normalize(uSun.xz)); float f=1.-exp(-max(0.,d-35.)*dens*exp(-max(0.,vW.y)*.004)); f*=mix(1.12,.92,lit); vec3 hz=mix(vec3(.74,.50,.68),vec3(1.,.70,.40),smoothstep(.15,.95,s)); c=mix(c,vec3(dot(c,vec3(.3,.59,.11))),f*.45); return mix(c,hz,clamp(f,0.,1.)*.88); }
// 9. ambient occlusion: baked once from the footprints (r = touching the ground, g = how closed-in the spot is), so it is one texture read
float occl(vec3 n){ vec2 u=vW.xz/400.+.5; if(max(abs(vW.x),abs(vW.z))>199.) return 1.; float hi=1.-smoothstep(1.,17.,vW.y);
 if(n.y>.6){ if(vW.y>.7) return 1.; vec2 a=texture2D(uAO,u).rg; return (1.-.72*smoothstep(.04,.55,a.r))*(1.-.55*smoothstep(.12,.62,a.g)); }
 if(n.y<-.4) return .42; float g=texture2D(uAO,u+n.xz*3./400.).g; return (1.-.60*smoothstep(.46,.74,g)*hi)*(1.-.38*(1.-smoothstep(0.,1.5,vW.y))); }
// rain streaks under each floor slab, splash-back grime, patched plaster, hairline cracks, chipped render, damp ground, rust, smudged glass
float wear(inout vec3 c,vec3 an,vec2 t,vec4 a,vec4 b){ float w=gW*uWear, d=distance(vW,cameraPosition), nr=1.-smoothstep(70.,210.,d); vec4 p=texture2D(uNoise,t*.021+.37), q=texture2D(uNoise,t*.045+.11), z=texture2D(uNoise,t*.31+.6); float fw=max(fwidth(q.a),.0016);
 float cr=(1.-smoothstep(.45,1.5,abs(q.a-.5)/fw))*smoothstep(.62,.78,p.r)*nr*(1.-gG);
 if(an.y<.5){ float st=texture2D(uNoise,vec2(t.x*.47,t.y*.013)).r*.65+texture2D(uNoise,vec2(t.x*1.3,t.y*.02)).a*.35, fr=fract(vW.y/3.5-.03), sk=smoothstep(.50,.72,st)*fr*fr*(1.-smoothstep(.93,1.,fr))*(1.-gG), gr=(1.-smoothstep(0.,1.1+a.r*2.2,vW.y));
  float pe=max(fwidth(p.a),.004), pa=smoothstep(.655-pe,.655+pe,p.a), pr=pa*(1.-smoothstep(.655+pe,.675+pe*2.,p.a)); c=mix(c,c*vec3(1.03,1.03,1.02)+.02,pa*w*.6*(1.-gG)); c*=1.-pr*.09*w*(1.-gG);
  c=mix(c,c*vec3(.60,.52,.56),(sk*.50+gr*.50)*w); float ze=max(fwidth(z.a),.006), lo=smoothstep(3.2,.2,vW.y), ch=smoothstep(.80-ze,.80+ze,z.a+lo*.05)*lo*(1.-gG); c=mix(c,c*vec3(.74,.62,.58),ch*w*.8*nr); gR=clamp(gR+(sk*.15-pa*.12)*w,.05,1.); }
 else { float dp=smoothstep(.58,.70,p.a); c=mix(c,c*vec3(.66,.60,.66),dp*w*.36); c*=1.-w*.04*smoothstep(.60,.78,z.r); if(vW.y<.5){ gR=mix(gR,.24,dp*w*.75); gS=mix(gS,.07,dp*w); } cr*=.7; }
 if(gM>.3){ float ru=smoothstep(.60,.74,z.a*.6+b.a*.4); c=mix(c,mix(c,vec3(.50,.27,.17),.6),ru*w*.7); gM*=1.-ru*.8; gR=mix(gR+(b.g-.5)*.3,.85,ru); }
 gG*=1.-uWear*.6*smoothstep(.46,.72,b.a*.55+q.r*.45); return cr*w; }
// what a shiny surface sees: the sky, or a neighbouring building found by walking the baked footprint map
vec3 mirror(vec3 d,float rough){ vec3 c=skyEnv(d,rough); float hit=0.,st=2.; vec3 p=vW; for(int i=0;i<6;i++){ p+=d*st; st*=1.55; if(max(abs(p.x),abs(p.z))<199.) hit=max(hit,smoothstep(.62,.86,texture2D(uAO,p.xz/400.+.5).g)*(1.-smoothstep(13.,18.,p.y))); } vec3 h=normalize(vec3(d.x,0.,d.z)+1e-4); return mix(c,mix(vec3(.38,.24,.50),vec3(.98,.80,.56),smoothstep(-.2,.5,-dot(h,uSun))),hit*.85); }
vec3 glass(vec3 P,vec3 n,float lit,float glow){ vec3 V=normalize(cameraPosition-vW); vec4 b=texture2D(uNoise,vW.xy*.05+vW.zz*.05); vec3 m=normalize(n+vec3(b.r-.5,(b.g-.5)*.7,b.b-.5)*.06), d=reflect(-V,m); d.y=abs(d.y)*.9+.03; float nv=max(dot(m,V),0.), F=max(schlick(nv,.14),.96*pow(1.-nv,1.35)); vec3 room=P*mix(.86,1.,glow); return mix(room,mirror(d,.05)*(1.15+.1*lit),F*mix(1.,.5,glow)); }
uniform float uNight; uniform vec4 uL[10];
// after sunset: violet moonlight, warm pools under the lamps, anything that glows stays lit
vec3 nite(vec3 P,vec3 base,vec3 n,float ink,float glow,float ar,float d){ if(uNight<=0.) return P; vec3 L=vec3(0.); for(int i=0;i<10;i++){ vec3 v=uL[i].xyz-vW; float q=length(v),a=max(0.,1.-q/uL[i].w); L+=a*a*(.30+.70*max(dot(n,v/q),0.))*(i>7?vec3(1.15,1.15,1.5):vec3(1.75,1.10,.58)); }
 vec3 N=base*mix(vec3(.30,.15,.52),vec3(.46,.36,.88),n.y*.5+.5)*(.70+.65*ar)*(1.+.35*max(dot(n,normalize(vec3(.5,.35,.75))),0.))*1.25+vec3(.035,.012,.09)+base*L; N=mix(N,vec3(.05,.015,.10),ink*.85); N=mix(N,vec3(.20,.10,.38),(1.-exp(-max(0.,d-40.)*.0042))*.8); return mix(P,mix(N,P,smoothstep(.1,.55,glow)),uNight); }
#ifdef ROOM
uniform vec3 uRA,uRS,uRP; uniform vec4 uRB; // ambient, screen colour, screen spot, box (length, half width, ceiling, 0)
vec3 finish(vec3 base,vec3 n,float ink,float glow){ gK=1.; vec3 an=abs(n); vec2 t=an.y>.6?vW.xz:(an.x>an.z?vW.zy:vW.xy); vec4 a=texture2D(uNoise,t*.045+.2),b=texture2D(uNoise,t*.21);
 float key=smoothstep(-.75,.95,n.y*.8+n.x*-.18+n.z*.12+(b.g-.5)*.28), dw=min(uRB.y-abs(vW.z),uRB.x-vW.x), dh=uRB.z-vW.y; float ao=(1.-.30*exp(-max(dw,0.)*1.7))*(1.-.16*exp(-max(dh,0.)*1.5))*mix(.5,1.,gA);
 vec3 v=uRP-vW; float d=length(v); vec3 P=base*(uRA*mix(vec3(.62,.50,.80),vec3(1.14,1.05,.93),key))*ao+base*uRS*max(dot(n,v/d),0.)*2.2/(1.+d*d*.035);
 vec3 V=normalize(cameraPosition-vW); float nv=max(dot(normalize(vN),V),0.); P+=uRA*vec3(1.,.93,.84)*pow(max(dot(n,normalize(V+vec3(0.,1.,0.))),0.),mix(90.,6.,sqrt(gR)))*(1.-gR)*.45; P+=base*uRA*gT*pow(1.-nv,2.6)*1.5;
 P*=.90+.22*a.r; P+=(b.g-.5)*.06; P=mix(P,base*1.06,glow); P=mix(P,PLUM,clamp(ink,0.,1.)*.86); return P*(.88+.24*texture2D(uPaper,gl_FragCoord.xy/uRes).r); }
#else
vec3 finish(vec3 c,vec3 n,float ink,float glow){ gK=1.; vec3 an=abs(n); vec2 t=an.y>.6?vW.xz:(an.x>an.z?vW.zy:vW.xy); float d=distance(vW,cameraPosition); vec4 a=texture2D(uNoise,t*.013);
 if(gW>0.){ if(an.y<.5){ float fr=fract(vW.y/3.5-.03), sk=smoothstep(.50,.70,texture2D(uNoise,vec2(t.x*.47,t.y*.013)).r)*fr*fr*(1.-smoothstep(.93,1.,fr))*(1.-gG), gr=1.-smoothstep(0.,1.1+a.g*2.2,vW.y); c*=mix(vec3(1.),vec3(.60,.52,.56),(sk+gr)*.5*gW); } else c*=mix(vec3(1.),vec3(.66,.60,.66),smoothstep(.58,.70,a.a)*gW*.36); }
 vec3 L=vec3(0.); if(d<150.) for(int i=0;i<10;i++){ vec3 v=uL[i].xyz-vW; float q=length(v),k=max(0.,1.-q/uL[i].w); L+=k*k*(.30+.70*max(dot(n,v/q),0.))*(i>7?vec3(1.15,1.15,1.5):vec3(1.75,1.10,.58)); }
 vec3 N=c*mix(vec3(.30,.15,.52),vec3(.46,.36,.88),n.y*.5+.5)*(.70+.65*a.r)*(1.+.35*max(dot(n,vec3(.507,.355,.761)),0.))*1.25+vec3(.035,.012,.09)+c*L; N=mix(N,vec3(.05,.015,.10),clamp(ink,0.,1.)*.85); N=mix(N,vec3(.20,.10,.38),(1.-exp(-max(0.,d-40.)*.0042))*.8);
 N=mix(N,mix(c*1.05,PLUM,clamp(ink,0.,1.)*.86),smoothstep(.1,.55,glow)); return N+(1.-N)*clamp(N*1.5-.25,0.,1.)*.30; }
#endif
`
const VERT = /* glsl */ `
varying vec3 vW,vN,vC; varying vec2 vUv; varying float vF; uniform float uTime,uGrow;
float rise(float t0,float st){ float s=clamp((uGrow-t0-st*.10)/.26,0.,1.)*9.2, f=floor(s); return 3.5*(f+smoothstep(0.,.7,s-f)); }
const vec2 WD=vec2(.86,.51);
float gust(vec2 p){ float a=dot(p,WD), c=dot(p,vec2(-WD.y,WD.x)); return smoothstep(-.7,1.,sin(a*.085-uTime*1.5+sin(c*.06+uTime*.25)*1.4)*.7+sin(a*.19-uTime*2.6+c*.11)*.3); }
vec2 bend(vec2 o,float h){ float g=gust(o), ph=o.x*.7+o.y*.9; return (WD*(.10+.62*g)+vec2(sin(uTime*1.9+ph),cos(uTime*1.6+ph))*.09*(.4+g))*h*h*.022; }
#ifdef TREE
attribute vec4 aQ;
#endif
#ifdef STATIC
varying vec3 vM; attribute vec2 aG,aM; attribute vec3 aC; attribute float aF;
#endif
void main(){ mat4 m=modelMatrix; vUv=uv; vC=vec3(1.); vF=0.; vec3 p=position;
#ifdef USE_INSTANCING
 m=m*instanceMatrix;
#endif
#ifdef USE_INSTANCING_COLOR
 vC=instanceColor.rgb;
#endif
#ifdef STATIC
 vC=aC; vF=aF; float py=min(p.y,rise(aG.x,aG.y)+.04); if(aF>.5) vUv.y-=p.y-py; p.y=py; vM=vec3(aM,clamp((uGrow-aG.x-.28)/.17,0.,1.));
#endif
#ifdef USE_INSTANCING
 vec3 go=vec3(m[3].x,0.,m[3].z);
#ifdef HILL
 go.y=m[3].y;
#endif
 float gd=.34+.38*fract(sin(dot(go.xz,vec2(12.98,78.23)))*43758.5), g=clamp((uGrow-gd)/.22,0.,1.);
#endif
#ifdef TREE
 p=mix(aQ.xyz,p,smoothstep(0.,1.,clamp((g*1.5-aQ.w)/.5,0.,1.)));
#endif
 vec4 w=m*vec4(p,1.); vN=normalize(mat3(m)*normal);
#if defined(USE_INSTANCING)&&!defined(TREE)
 w.xyz=go+(w.xyz-go)*g*(1.+.22*sin(g*3.1416));
#endif
#ifdef GRASS
 float gl=1.-smoothstep(60.,95.,distance(go,cameraPosition)), gu=gust(go.xz); vec2 wv=WD*(.12+1.05*gu)+vec2(sin(uTime*4.1+go.x*1.7+go.z),cos(uTime*3.7+go.z*1.9))*.16*(.3+gu); w.xz+=wv*p.y*p.y*.42; w.y*=gl*(1.-.22*gu*p.y); vF=gu; vN=normalize(vec3(wv.x*.25,1.,wv.y*.25)+vN*.35);
#endif
#if defined(SWAY)||defined(TREE)||defined(WIND)
 w.xz+=bend(go.xz,min(w.y,9.));
#endif
#ifdef SWAY
 { float g2=gust(w.xz); w.xyz+=vec3(sin(uTime*5.3+w.x*2.1+w.y*3.),cos(uTime*6.1+w.z*2.3+w.x)*.7,cos(uTime*4.7+w.z*2.+w.y*2.))*(.012+.05*g2); }
#endif
#ifdef DRIFT
 { float k=fract(sin(dot(go.xz,vec2(39.3,11.1)))*4375.5); if(k>.55){ float u=fract(uTime*(.10+.12*k)+k*7.), y=uTime*(5.+k*6.), hp=abs(sin(u*22.+k*9.))*.32*sin(u*3.1416); vec3 q=w.xyz-go; q=vec3(q.x*cos(y)-q.z*sin(y),q.x*sin(y*.7),q.x*sin(y)+q.z*cos(y)); w.xyz=go+q*smoothstep(0.,.12,u)*smoothstep(1.,.88,u); w.xz+=WD*(u-.5)*9.; w.y+=hp+.05; } }
#endif
 vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`
const FRAG = {
  static: `
varying vec3 vM;
float box(vec2 c,vec2 a,vec2 b,vec2 f){vec2 s=smoothstep(a-f,a+f,c)*(1.-smoothstep(b-f,b+f,c));return s.x*s.y;}
float h2(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){ gW=1.; gR=vM.x; gM=vM.y; vec3 c=vC; float ink=0.,gl=0.; int T=int(vF+.5); vec3 n=normalize(vN);
 if(T>0){ vec2 sz=T==1?vec2(3.2,3.5):T==2?vec2(3.6,3.5):T==4?vec2(3.,3.1):T==6?vec2(3.6,3.5):vec2(2.2,1.75); vec2 q=vUv/sz,id=floor(q),u=fract(q),f=fwidth(q)*.75; float far=1.-smoothstep(.10,.34,max(f.x,f.y)); float r=h2(id+floor(vC.r*99.));
  vec2 a=T==1?vec2(.05,.30):T==2?(r>.5?vec2(.28,.0):vec2(.16,.34)):T==4?vec2(.28,.32):T==6?vec2(.10,.07):vec2(.03,.04), b=T==1?vec2(.95,.76):T==2?(r>.5?vec2(.58,.64):vec2(.84,.70)):T==4?vec2(.72,.72):T==6?vec2(.90,.49):vec2(.97,.96);
  float on=(T==4?step(.3,r):1.)*step(h2(id*3.1+7.),vM.z*1.01-.005), w=box(u,a,b,f)*on, wi=box(u,a+.028,b-.028,f)*on; float m=0.; if(T==6){ vec2 uu=vec2(fract((u.x-.12)/.76*3.),u.y); float iv=step(.12,u.x)*step(u.x,.88); w=max(w,iv*box(uu,vec2(.16,.68),vec2(.84,.86),f*vec2(3.9,1.))); wi=max(wi,iv*box(uu,vec2(.24,.70),vec2(.76,.84),f*vec2(3.9,1.))); } if(T==1||T==6){ m=max(max(1.-smoothstep(.0,.012+f.x,abs(u.x-.5)),1.-smoothstep(.0,.012+f.x,abs(u.x-.275))),1.-smoothstep(.0,.012+f.x,abs(u.x-.725))); }
  float lt=step((T==5?.86:.80)-.36*uNight,h2(id*1.7+3.)); vec3 g=mix(mix(vec3(.24,.17,.40),vec3(.42,.30,.55),smoothstep(.2,.9,u.y+u.x*.4-.2)),vec3(1.,.74,.30),lt); if(T==5) g=mix(vec3(.16,.36,.72),vec3(.40,.66,.92),u.y); if(T==2&&r>.5) g=vec3(.50,.27,.24);
  c=mix(c,g,w*mix(.7,1.,far)); if(!(T==2&&r>.5)){ gR=mix(gR,.07,w); gS=mix(gS,.05,w); gM*=1.-w; gG=wi*(1.-m); } gl=w*lt*(T==2||T==5?0.:.62); ink=max((w-wi)*.9,wi*m*.75)*far; }
 if(T==2){ float y=fract(vW.y/3.5); gA=.50+.38*smoothstep(0.,.30,y)*(1.-smoothstep(.55,1.,y)); } vec3 o=finish(c,n,ink,gl); gl_FragColor=vec4(o,1.);}`,
  leaf: `void main(){ vec4 t=texture2D(uMap,vUv); if(t.a<.5) discard; gR=.46; gT=.55; vec3 n=normalize(vN); gA=.52+.48*smoothstep(-.35,.65,n.y+(t.r-.5)*.5); vec3 o=finish(vC*(.78+t.r*.72),n,t.g*.62,0.); gl_FragColor=vec4(o,1.);}`,
  solid: `void main(){ gW=.7;
#ifdef METAL
 gR=.26; gM=.45; gS=.08;
#endif
 gl_FragColor=vec4(finish(vC,normalize(vN),0.,0.),1.);}`,
  rstat: `varying vec3 vM; void main(){ gR=vM.x; int T=int(vF+.5); vec3 n=normalize(vN),c=vC,an=abs(n); float ink=0.,gl=0.,al=an.x>an.z?vW.z:vW.x; gA=1.;
 if(T==1) gl=1.; else if(T==2){ vec2 w=an.y>.6?vW.xz:vec2(vW.y,al); float g=texture2D(uNoise,vec2(w.x*.9,w.y*.09)).g; c*=.80+.42*g; float s=abs(fract(w.x*3.2)-.5); ink=(1.-smoothstep(0.,.03,.5-s))*.35; gR=.38; }
 else if(T==3){ float q=al*17.+texture2D(uNoise,vec2(al*.35,vW.y*.10)).r*7.; c*=.74+.34*(.5+.5*sin(q)); ink=smoothstep(.93,1.,sin(q+3.4))*.32; gT=.35; gR=.9; }
 else if(T==4){ vec2 q=abs(fract(vW.xz/.6)-.5),fw=fwidth(vW.xz/.6); ink=max(smoothstep(.5-fw.x*1.6,.5,q.x),smoothstep(.5-fw.y*1.6,.5,q.y))*.30*(1.-smoothstep(.1,.4,max(fw.x,fw.y))); gR=.22; }
 else if(T==5){ c*=.86+.28*texture2D(uNoise,vW.xz*.9).b; gR=.95; }
 else if(T==6){ float s=abs(fract(al*2.2)-.5); c*=.94+.10*step(.25,s); ink=(1.-smoothstep(0.,.035,abs(s-.25)))*.30; }
 gl_FragColor=vec4(finish(c,n,ink,gl),1.); }`,
  panel: `void main(){ vec4 t=texture2D(uMap,vUv); if(t.a<.05) discard; gR=.6; vec3 o=finish(t.rgb,normalize(vN),0.,uGlow); gl_FragColor=vec4(o,t.a); }`,
  mural: `void main(){ vec4 t=texture2D(uMap,vUv); if(t.a<.02||uGrow<.8) discard; gR=.34; gW=.22; vec3 c=t.rgb; float i=1.-smoothstep(.05,.16,max(c.r,max(c.g,c.b))); vec3 o=finish(c,normalize(vN),i,.84); gl_FragColor=vec4(o,t.a*mix(i*.55,1.,gK)*smoothstep(.85,1.,uGrow));}`,
  grass: `void main(){ gR=.5; gT=.7; vec3 c=vC*(.62+.62*vUv.y)*(.90+.26*vF); gl_FragColor=vec4(finish(c,normalize(vN),.10+.34*vUv.y*(1.-gK),0.),1.);}`,
  block: `void main(){ vec2 e=min(vUv,1.-vUv),f=fwidth(vUv); float i=1.-smoothstep(0.,1.4,min(e.x/f.x,e.y/f.y)); float d=distance(vW,cameraPosition),l=smoothstep(.0,.3,dot(normalize(vN),uSun)); vec3 c=paperAt()*mix(.84,1.,l); c=mix(c,INK,i*.5*(1.-smoothstep(500.,1500.,d))); c=mix(c,mix(paperAt(),vec3(.98,.80,.66),smoothstep(.2,.8,uSky)),smoothstep(500.,2300.,d)*.85); c*=mix(vec3(1.),vec3(.22,.13,.42),uNight); gl_FragColor=vec4(c,1.);}`,
  ground: `void main(){ if(length(vW.xz)>505.) discard; gW=.75; vec2 u=vW.xz/400.+.5; float in1=step(max(abs(vW.x),abs(vW.z)),199.5); vec3 c=mix(vec3(.66,.52,.44),texture2D(uMap,u).rgb,in1); float iv=1.-texture2D(uInk,u).r, iw=max(fwidth(iv)*.8,.06); float ink=smoothstep(.45-iw,.45+iw,iv)*in1*(1.-.6*smoothstep(90.,260.,distance(vW,cameraPosition)));
 float ct=smoothstep(.12,.85,texture2D(uAO,u).r)*in1; gA=1.-.62*ct; vec3 o=finish(c,vec3(0.,1.,0.),ink*.8,0.);
 vec2 a=arr(vW); vec4 b=texture2D(uNoise,vW.xz*.045), s=texture2D(uNoise,vW.xz*.03+vec2(uTime*.012,-uTime*.017)), g=texture2D(uNoise,vW.xz*.16-vec2(uTime*.02,0.));
 float wd=2.3+(b.r-.5)*4.6+(g.a-.5)*1.2, fr=uProg-a.x+(b.a-.5)*10., on=smoothstep(0.,1.5,fr), q=wd-a.y;
 float body=smoothstep(0.,.22,q)*on; float halo=exp(-max(0.,-q)*.42)*on*(1.-body);
 o=mix(o,vec3(.45,.16,.95),halo*.62); vec3 wet=lilac(s.r*.55+g.r*.45+.05+smoothstep(0.,1.4,q)*.12-.08), wn=normalize(vec3(s.g-.5+g.r-.5,2.2-smoothstep(.9,0.,q)*1.4,s.a-.5+g.a-.5)); gR=.10; gS=.09; gM=0.; { vec3 V=normalize(cameraPosition-vW), m=normalize(wn+vec3(0.,2.2,0.)), d=reflect(-V,m); d.y=abs(d.y)+.01; float nv=max(dot(m,V),0.), F=max(schlick(nv,.04),.62*pow(1.-nv,3.)); wet=mix(wet*.96+pbr(wet,wn,1.,.5)*.22,mirror(d,.12),F); } wet*=mix(vec3(1.),vec3(.40,.27,.60),ct); wet*=mix(vec3(1.),vec3(.62,.52,.80),uNight); o=mix(o,wet,body);
 gl_FragColor=vec4(o,1.);}`,
}
FRAG.ground = FRAG.ground.replace(
  /\{ vec3 V=normalize\(cameraPosition-vW\), m=.*?mirror\(d,\.12\),F\); \}/s,
  '{ float F=pow(1.-max(normalize(cameraPosition-vW).y,0.),3.); wet=mix(wet,vec3(.62,.46,.95),F*.5); }',
)
const SKY = `
varying vec3 vD;
void main(){ vec3 d=normalize(vD); float e=d.y, az=atan(d.x,d.z)/6.28318530718; vec4 n=texture2D(uNoise,vec2(az*2.,e*.9)), n2=texture2D(uNoise,vec2(az*7.,e*3.2)); e+=(n2.g-.5)*.035;
 vec3 P=mix(vec3(1.,.82,.44),vec3(1.,.60,.29),smoothstep(-.02,.15,e)); P=mix(P,vec3(.96,.44,.38),smoothstep(.13,.40,e)); P=mix(P,vec3(.60,.25,.55),smoothstep(.36,.80,e));
 float cy=e*2.1; float c=textureLod(uNoise,vec2(az*3.+uTime*.0016,cy),0.).r*.62+textureLod(uNoise,vec2(az*9.+uTime*.003,cy*2.7),0.).a*.38, m=smoothstep(-.01,.05,e)*(1.-smoothstep(.45,.75,e));
 float c1=smoothstep(.54,.57,c)*m,c2=smoothstep(.62,.65,c)*m; P=mix(P,mix(vec3(1.,.72,.44),vec3(.86,.42,.52),smoothstep(.05,.4,e)),c1*.85); P=mix(P,mix(vec3(1.,.90,.62),vec3(1.,.70,.58),smoothstep(.05,.4,e)),c2*.8);
 float hl=.030+.034*textureLod(uNoise,vec2(az*3.,.3),0.).r+.012*textureLod(uNoise,vec2(az*11.,.7),0.).r, hill=0.; P=mix(vec3(.96,.62,.44),P,smoothstep(-.01,.05,d.y)); float sd=dot(d,uSun); P=mix(P,vec3(1.,.80,.40),uGold*(pow(max(sd,0.),7.)*.62+pow(max(sd,0.),60.)*.35)); P=mix(P,vec3(1.,.97,.80),uGold*smoothstep(.9982,.9987,sd));
 if(uNight>0.){ vec3 N=mix(vec3(.50,.19,.52),vec3(.17,.08,.40),smoothstep(-.02,.24,d.y)); N=mix(N,vec3(.045,.025,.15),smoothstep(.16,.72,d.y)); N+=vec3(.09,.035,.15)*c1+vec3(.05,.02,.09)*c2; vec3 q=d*70.,id=floor(q),f2=fract(q)-.5; float h=fract(sin(dot(id,vec3(12.98,78.23,37.7)))*43758.5); N+=vec3(.95,.92,1.)*step(.972,h)*smoothstep(.13+.12*fract(h*91.),0.,length(f2))*(.55+.45*sin(uTime*2.+h*900.))*smoothstep(.05,.3,d.y); P=mix(P,N,smoothstep(0.,1.,uNight*1.7-.7*smoothstep(-.1,.9,sd))); }
 vec3 S=paperAt(); float li=(1.-smoothstep(.7,1.7,abs(c-.56)/clamp(fwidth(c),.0004,.012)))*m*.34; S=mix(S,INK,li);
 float f=uSky*2.3-.55-d.y*.9+(n.r-.5)*.8, k=smoothstep(0.,.02,f)*step(.001,uSky), ed=k*(1.-smoothstep(.02,.12,f)); vec3 C=mix(S,P,k); C=mix(C,lilac(n2.r+.1),ed*step(uSky,.98)); gl_FragColor=vec4(C,1.);}`

// eroded hills: r = height, g = where the water ran
const TER = `uniform sampler2D uT2; uniform float uS; float th(vec2 u){ return texture2D(uT2,u).r; }`
const TERF = `uniform float uRain;
void main(){ float r=vF; if(r<440.) discard; float e=1./512.; float hx=th(vUv+vec2(e,0.))-th(vUv-vec2(e,0.)),hz=th(vUv+vec2(0.,e))-th(vUv-vec2(0.,e)); vec3 n=normalize(vec3(-hx,uS*e*2.,-hz)); float fl=texture2D(uT2,vUv).g,h=th(vUv),d=distance(vW,cameraPosition),sl=1.-n.y;
 vec4 a=texture2D(uNoise,vW.xz*.0016),b=texture2D(uNoise,vW.xz*.011); float lit=smoothstep(.10,.62,dot(n,uSun)+max(0.,.5-uSun.y)*n.y+(b.g-.5)*.25), rel=smoothstep(500.,900.,r);
 float ch=h/12.,cw=fwidth(ch),ct=(1.-smoothstep(cw*.6,cw*1.7,abs(fract(ch+.5)-.5)))*(1.-smoothstep(.25,.6,cw))*step(.6,h); float mj=(1.-smoothstep(cw*.25,cw*.7,abs(fract(ch/5.+.5)-.5)))*step(.6,h);
 float hh=(vW.x+vW.z)*.045+a.r*2.,hw=fwidth(hh),hat=smoothstep(.55,.9,abs(fract(hh)-.5)*2.)*(1.-smoothstep(.25,.7,hw))*(1.-lit); float run=smoothstep(.66,.93,fl)*rel;
 vec3 S=vec3(1.)*(1.-(1.-lit)*.22*rel); S=mix(S,INK,clamp(ct*.34+mj*.4+hat*.42*rel+run*.10,0.,.85)); S*=paperAt(); float wv=.5+.5*sin(fl*30.-uTime*7.+h*.25); S=mix(S,mix(vec3(.45,.20,.95),vec3(.78,.66,1.),wv),run*uRain*.9); S=mix(S,paperAt(),smoothstep(1700.,3600.,d)*.9);
 vec3 c=mix(vec3(.80,.62,.30),vec3(.72,.40,.29),smoothstep(.05,.24,sl+(b.r-.5)*.08)); c=mix(c,vec3(.45,.52,.22),smoothstep(.36,.72,fl)*.8); c=mix(c,vec3(.75,.60,.40),(1.-rel)*.6); gR=.92;
 vec3 P=mix(mix(c*vec3(.58,.40,.72),vec3(.30,.12,.42),.32),c*vec3(1.13,.95,.79)+vec3(.08,.03,0.),lit)*(.88+.24*a.r)+pbr(c,n,lit,b.g)*.7; P=aerial(P,.00062,lit); P=mix(P,vec3(.96,.62,.44),smoothstep(2300.,2990.,max(abs(vW.x),abs(vW.z))));
 P*=mix(vec3(1.),vec3(.24,.15,.46),uNight); float k=smoothstep(0.,.05,uSky*1.6-.35-a.r*.6)*step(.001,uSky)*smoothstep(0.,.16,smoothstep(620.,1500.,r)+(a.g-.5)*.5-.12); gl_FragColor=vec4(mix(S,P,max(k,uNight)),1.);}`

// ---------- geometry builder ----------
const V = (x, y, z) => new THREE.Vector3(x, y, z)
class Builder {
  p = []
  n = []
  u = []
  c = []
  f = []
  L = []
  g = []
  m = []
  foot = []
  t0 = 0
  st = 0
  at(t0, st = 0) {
    this.t0 = t0
    this.st = st
    return this
  }
  tag(col) {
    this.g.push(this.t0, this.st)
    this.m.push(...(SURF.get(col) ?? [0.82, 0]))
  }
  quad(a, b, c, d, n, col, fac = 0, uv = [0, 0, 1, 0, 1, 1, 0, 1]) {
    for (const i of [0, 1, 2, 0, 2, 3]) {
      const v = [a, b, c, d][i]
      this.p.push(v.x, v.y, v.z)
      this.n.push(n.x, n.y, n.z)
      this.u.push(uv[i * 2], uv[i * 2 + 1])
      this.c.push(...col)
      this.f.push(fac)
      this.tag(col)
    }
  }
  line(a, b, w = 1) {
    this.L.push([a, b, w, this.t0, this.st])
  }
  // poly in [east,north]; walls facing outward, flat roof
  prism(poly, y0, y1, col, o = {}) {
    let A = 0
    poly.forEach((p, i) => {
      const q = poly[(i + 1) % poly.length]
      A += p[0] * q[1] - q[0] * p[1]
    })
    if (A < 0) poly = [...poly].reverse()
    if (y0 < 0.5 && y1 > 1) this.foot.push(poly)
    const w = o.w ?? 1
    let run = 0
    poly.forEach((p, i) => {
      const q = poly[(i + 1) % poly.length],
        a = V(p[0], y0, -p[1]),
        b = V(q[0], y0, -q[1]),
        len = a.distanceTo(b),
        n = V(q[1] - p[1], 0, q[0] - p[0]).normalize(),
        a2 = a.clone().setY(y1),
        b2 = b.clone().setY(y1),
        fac = typeof o.fac === 'function' ? o.fac(i, len) : (o.fac ?? 0),
        bays = fac === 1 ? 3.2 : fac === 2 ? 3.6 : fac === 4 ? 3 : fac === 6 ? 3.6 : 2.2,
        s = Math.max(1, Math.round(len / bays)) * bays
      this.quad(a, b, b2, a2, n, col, len < 2.4 ? 0 : fac, [0, 0, s, 0, s, y1 - y0, 0, y1 - y0])
      if (w) {
        this.line(a, a2, w)
        this.line(a2, b2, w)
        if (!o.nobase) this.line(a, b, w * 0.7)
      }
      run += len
    })
    const tri = THREE.ShapeUtils.triangulateShape(
        poly.map((p) => new THREE.Vector2(...p)),
        [],
      ),
      rc = o.roof ?? col
    for (const t of tri) {
      const [a, b, c] = t.map((i) => V(poly[i][0], y1, -poly[i][1]))
      for (const v of [a, b, c]) {
        this.p.push(v.x, v.y, v.z)
        this.n.push(0, 1, 0)
        this.u.push(0, 0)
        this.c.push(...rc)
        this.f.push(0)
        this.tag(rc)
      }
    }
  }
  beam(a, b, w, col) {
    const d = b.clone().sub(a).normalize(),
      s = V(0, 1, 0).cross(d)
    if (s.lengthSq() < 0.01) s.set(1, 0, 0)
    s.normalize().multiplyScalar(w / 2)
    const u = d
        .clone()
        .cross(s)
        .normalize()
        .multiplyScalar(w / 2),
      C = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([i, j]) => s.clone().multiplyScalar(i).addScaledVector(u, j))
    for (let i = 0; i < 4; i++) {
      const p = C[i],
        q = C[(i + 1) % 4],
        n = p.clone().add(q).normalize(),
        Q = [a.clone().add(p), a.clone().add(q), b.clone().add(q), b.clone().add(p)]
      if (Q[1].clone().sub(Q[0]).cross(Q[2].clone().sub(Q[0])).dot(n) < 0) Q.reverse()
      this.quad(...Q, n, col)
    }
  }
  face(Q, n, col, fac = 0) {
    if (Q[1].clone().sub(Q[0]).cross(Q[2].clone().sub(Q[0])).dot(n) < 0) Q = [...Q].reverse()
    this.quad(...Q, n, col, fac)
  }
  box(e, n, y0, w, d, h, col, ang = 0, o = {}) {
    const c = Math.cos(ang),
      s = Math.sin(ang),
      P = [
        [-w / 2, -d / 2],
        [w / 2, -d / 2],
        [w / 2, d / 2],
        [-w / 2, d / 2],
      ].map(([a, b]) => [e + a * c - b * s, n + a * s + b * c])
    this.prism(P, y0, y0 + h, col, o)
    if (o.under) {
      const q = P.map((p) => V(p[0], y0, -p[1]))
      this.quad(q[0], q[3], q[2], q[1], V(0, -1, 0), col)
    }
  }
  mesh(mat) {
    const g = new THREE.BufferGeometry(),
      a = (k, v, s) => g.setAttribute(k, new THREE.Float32BufferAttribute(v, s))
    a('position', this.p, 3)
    a('normal', this.n, 3)
    a('uv', this.u, 2)
    a('aC', this.c, 3)
    a('aF', this.f, 1)
    a('aG', this.g, 2)
    a('aM', this.m, 2)
    return new THREE.Mesh(g, mat)
  }
}

const COL = {
  cream: hex(0xf0e2c6),
  white: hex(0xfbf3e2),
  slab: hex(0xe2d2b6),
  inner: hex(0xd8bf98),
  roof: hex(0xe9dccb),
  stone: hex(0x8d7f8c),
  granite: hex(0x4b4560),
  blue: hex(0x3c78c8),
  glass: hex(0x3c62b0),
  arena: hex(0xf3e5cd),
  red: hex(0xd8344a),
  solar: hex(0x35407e),
  lamp: hex(0xe9e4ee),
  tin: hex(0x4aa3dc),
  steel: hex(0xc9bfd7),
  car1: hex(0xf2ede4),
  car2: hex(0x4a4360),
  car3: hex(0xd8344a),
  car4: hex(0x3f8fd0),
}
// [roughness, metalness] per surface; everything else is matte plaster
const SURF = new Map([
  [COL.solar, [0.16, 0.35]],
  [COL.glass, [0.08, 0.2]],
  [COL.lamp, [0.3, 0.85]],
  [COL.steel, [0.28, 0.9]],
  [COL.granite, [0.22, 0]],
  [COL.tin, [0.34, 0.7]],
  [COL.white, [0.6, 0]],
  [COL.car1, [0.18, 0.15]],
  [COL.car2, [0.18, 0.5]],
  [COL.car3, [0.18, 0.4]],
  [COL.car4, [0.18, 0.5]],
])
export const SITE = {
  A: [
    [-105, 16],
    [-104, 51],
    [-59, 91],
    [33, 105],
    [35, 92],
    [2.6, 90.5],
    [-48, 83.5],
    [-87, 45],
    [-95, 38],
    [-95, 16],
  ],
  B1: [
    [-14, 34],
    [-14, 23],
    [46, 22],
    [46, 33],
  ],
  B2: [
    [5, 22],
    [5, -42],
    [19, -42],
    [20, 22],
  ],
  C: [
    [-87, -14],
    [-87, -25],
    [-54, -25],
    [-56, 25],
    [-66, 25],
    [-65, -9],
    [-69, -13],
  ],
  D: [
    [44, 99],
    [46, 83],
    [49, 84],
    [49, 78],
    [47, 78],
    [50, 58],
    [91, 63],
    [89, 73],
    [59, 69],
    [57, 80],
    [59, 80],
    [58, 85],
    [56, 85],
    [55, 91],
    [85, 95],
    [83, 105],
  ],
  arena: [
    [8, 67],
    [34, 70.5],
    [31.5, 91],
    [5.5, 87],
  ],
  tower: [
    [-1, 75.5],
    [7.4, 74],
    [5.6, 90],
    [-3, 90],
  ],
  canteen: [
    [-44, -59],
    [-42, -72],
    [-15, -68],
    [-17, -55],
  ],
  fruit: [
    [17, 61],
    [31, 61],
    [31, 53.6],
    [17, 53.6],
  ],
  lawn: [
    [-38, 66],
    [-39, 47],
    [-35, 44],
    [-2, 44],
    [2, 46],
    [3, 65],
    [0, 68],
    [-19, 69.4],
    [-36, 69],
  ],
}
const PATHS = [
  [
    0,
    [
      [-119, -24],
      [-109, -23],
      [-107, -2],
      [-95, 0],
      [-83, 2],
      [-77, 9],
      [-76, 34],
      [-70, 39],
      [-41, 39.5],
      [2, 40],
      [7.5, 45],
      [8, 60],
      [5, 69],
    ],
  ],
  [
    126,
    [
      [-41, 39.5],
      [-41.5, 58],
      [-41, 68],
      [-36, 72.5],
      [-12, 73.5],
      [3, 72],
    ],
  ],
  [
    145,
    [
      [-22, 40],
      [-22, 24],
      [-17, 16],
      [-3, 12],
      [-2.5, -12],
      [-3, -36],
      [-12, -47],
      [-30, -50],
    ],
  ],
  [
    169,
    [
      [2, 40],
      [24, 40.5],
      [44, 41],
    ],
  ],
]
const inside = (p, P) => {
  let r = false
  for (let i = 0, j = P.length - 1; i < P.length; j = i++)
    if (
      P[i][1] > p[1] !== P[j][1] > p[1] &&
      p[0] < ((P[j][0] - P[i][0]) * (p[1] - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]
    )
      r = !r
  return r
}
const sd = (p, a, b) => {
  const x = b[0] - a[0],
    y = b[1] - a[1],
    t = Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / (x * x + y * y || 1)))
  return Math.hypot(p[0] - a[0] - x * t, p[1] - a[1] - y * t)
}
const near = (p, pl) => {
  let m = 1e9
  for (let i = 1; i < pl.length; i++) m = Math.min(m, sd(p, pl[i - 1], pl[i]))
  return m
}

async function arrivalTex(rest) {
  // g = distance to the spill. r, the time the paint gets here, stays 0: everything is painted already
  const N = 256,
    d = new Uint16Array(N * N * 4),
    pts = []
  for (const [, P] of PATHS)
    for (let i = 1; i < P.length; i++) {
      const l = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]),
        n = Math.ceil(l / 1.5)
      for (let k = 0; k < n; k++)
        pts.push([
          P[i - 1][0] + ((P[i][0] - P[i - 1][0]) * k) / n,
          P[i - 1][1] + ((P[i][1] - P[i - 1][1]) * k) / n,
        ])
    }
  for (let j = 0; j < N; j++) {
    await rest()
    for (let i = 0; i < N; i++) {
      const x = ((i + 0.5) / N - 0.5) * 400,
        n = -((j + 0.5) / N - 0.5) * 400
      let D = 1e9
      for (const p of pts) {
        const q = (p[0] - x) ** 2 + (p[1] - n) ** 2
        if (q < D) D = q
      }
      d[(j * N + i) * 4 + 1] = THREE.DataUtils.toHalfFloat(Math.sqrt(D))
    }
  }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat, THREE.HalfFloatType)
  t.minFilter = t.magFilter = THREE.LinearFilter
  t.needsUpdate = true
  return t
}
function groundTex(osm, soil) {
  const S = 2048,
    [c, x] = cv(S, S),
    [k, y] = cv(S, S),
    M = (p) => [(p[0] / 400 + 0.5) * S, (-p[1] / 400 + 0.5) * S],
    m = S / 400
  const poly = (P, f, ink = 2) => {
    for (const q of [x, y]) {
      q.beginPath()
      P.forEach((p, i) => q[i ? 'lineTo' : 'moveTo'](...M(p)))
      q.closePath()
    }
    x.fillStyle = f
    x.fill()
    y.fillStyle = '#fff'
    y.fill()
    if (ink) {
      y.lineWidth = ink
      y.strokeStyle = '#000'
      y.stroke()
    }
  }
  const strip = (P, w, f) => {
    x.lineJoin = x.lineCap = y.lineJoin = y.lineCap = 'round'
    for (const q of [x, y]) {
      q.beginPath()
      P.forEach((p, i) => q[i ? 'lineTo' : 'moveTo'](...M(p)))
    }
    x.lineWidth = w * m
    x.strokeStyle = f
    x.stroke()
  }
  x.fillStyle = '#a98a68'
  x.fillRect(0, 0, S, S)
  y.fillStyle = '#fff'
  y.fillRect(0, 0, S, S)
  poly(
    [
      [-112, 59],
      [-111, -30],
      [-54, -28],
      [-47, -82],
      [26, -69],
      [26, -21],
      [39, -20],
      [39, -8],
      [53, -8],
      [90, 45],
      [98, 77],
      [98, 104],
      [91, 113],
      [-60, 97],
    ],
    '#b7a4a0',
    3,
  )
  poly(
    [
      [-51, 34],
      [-51, -52],
      [2, -52],
      [3, 12],
      [-16, 20],
      [-16, 36],
    ],
    '#b5653c',
    1.5,
  )
  poly(
    [
      [-74, 71],
      [-88, 42],
      [-72, 41],
      [-43, 42],
      [-43, 73],
      [-52, 80],
    ],
    '#77803a',
    1.5,
  )
  poly(
    [
      [-46, 79.5],
      [-41, 75.5],
      [-12, 76.5],
      [-3, 76],
      [-2, 86],
    ],
    '#8a9440',
    2,
  )
  {
    const n = 160,
      [g, z] = cv(n, n),
      [g2, z2] = cv(n, n),
      D = z.createImageData(n, n),
      E = z2.createImageData(n, n)
    for (let i = 0; i < n * n; i++) {
      const f = soil[i * 2],
        q = soil[i * 2 + 1]
      D.data.set(
        f > 150
          ? [92, 34, 40, Math.min(165, (f - 150) * 1.9)]
          : [255, 190, 120, Math.max(0, (q - 128) * 1.1)],
        i * 4,
      )
      E.data.set([0, 0, 0, f > 206 ? 110 : 0], i * 4)
    }
    z.putImageData(D, 0, 0)
    z2.putImageData(E, 0, 0)
    for (const [q, im] of [
      [x, g],
      [y, g2],
    ]) {
      q.save()
      q.beginPath()
      ;[
        [-51, 34],
        [-51, -52],
        [2, -52],
        [3, 12],
        [-16, 20],
        [-16, 36],
      ].forEach((p, i) => q[i ? 'lineTo' : 'moveTo'](...M(p)))
      q.clip()
      const [a, b] = M([-52, 37]),
        [c2, d2] = M([4, -53])
      q.imageSmoothingQuality = 'high'
      q.drawImage(im, a, b, c2 - a, d2 - b)
      q.restore()
    }
  }
  const roads = osm.roads.filter((r) => r[0] !== 'steps' && r[0] !== 'footway')
  const W = (r) => (r[0] === 'service' ? 6 : r[0] === 'secondary' ? 13 : 6.5)
  for (const r of roads) {
    strip(r[1], W(r) + 0.8)
    y.lineWidth = (W(r) + 0.7) * m
    y.strokeStyle = '#000'
    y.stroke()
  }
  for (const r of roads) {
    strip(r[1], W(r), r[0] === 'service' ? '#9c8a96' : '#75687e')
    y.lineWidth = (W(r) + 0.1) * m
    y.strokeStyle = '#fff'
    y.stroke()
  }
  strip(
    [
      [-22, 40],
      [-21, 23],
      [-18, 17],
      [-2, 12],
      [-2, -49],
    ],
    3.4,
    '#a2909a',
  )
  {
    const n = 11
    for (let i = 0; i < n; i++)
      strip(
        [
          [-14.6 - i * 0.9, 38.4 + i * 0.55],
          [-15.2 - i * 0.9, 38.77 + i * 0.55],
        ],
        0.7,
        i % 2 ? '#6d6478' : '#f0c23a',
      )
  }
  strip(PATHS[1][1], 4, '#b8a3a8')
  poly(SITE.lawn, '#93a043', 3)
  poly(
    [
      [33, 45],
      [44, 45],
      [44, 64],
      [34, 66],
    ],
    '#a89298',
    1,
  )
  for (let i = 0; i < 2600; i++) {
    const p = [rr(-40, 4), rr(43, 70)]
    if (!inside(p, SITE.lawn)) continue
    const [a, b] = M(p)
    x.strokeStyle = pick(['#a8b04a88', '#7d8c3a88', '#c0b24e77', '#6f7f3a66'])
    x.lineWidth = rr(1.5, 4)
    x.beginPath()
    x.moveTo(a, b)
    x.lineTo(a + rr(-9, 9), b + rr(-4, 4))
    x.stroke()
  }
  for (let i = 0; i < 5000; i++) {
    const [a, b] = [rr(0, S), rr(0, S)]
    x.strokeStyle = pick(['#ffffff12', '#2a103a14', '#ff9a4012'])
    x.lineWidth = rr(3, 10)
    x.beginPath()
    x.moveTo(a, b)
    x.lineTo(a + rr(-40, 40), b + rr(-16, 16))
    x.stroke()
  }
  const a = tex(c),
    b = tex(k)
  for (const t of [a, b]) {
    t.anisotropy = 8
  }
  return [a, b]
}

export async function createWorld(renderer, W, H, eye, events, rest) {
  seed = firstSeed // the same campus every time it is built
  const osm = JSON.parse(new TextDecoder().decode(await asset('osm.json'))),
    scene = new THREE.Scene()
  const el = (16 * Math.PI) / 180,
    az = (242 * Math.PI) / 180,
    sun = V(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)) // golden hour: low in the west-south-west
  const sm = new THREE.WebGLRenderTarget(4, 4, {
    depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType),
  })
  const sc = new THREE.OrthographicCamera(-150, 150, 130, -130, 1, 600)
  sc.position
    .copy(sun)
    .multiplyScalar(300)
    .add(V(-8, 0, -30))
  sc.lookAt(-8, 0, -30)
  sc.updateMatrixWorld()
  const U = {
    uProg: { value: -60 },
    uSky: { value: 0 },
    uGrow: { value: 1 },
    uGold: { value: 0.9 },
    uWear: { value: 1 },
    uAO: { value: null },
    uRain: { value: 0 },
    uNight: { value: 0 },
    uGlow: { value: 0 },
    uHood: { value: null },
    uL: {
      value: [
        [-34, 7.6, 71, 14],
        [-20, 7.6, 71.5, 14],
        [-1, 7.6, 42.6, 13],
        [-47, 7.6, 36, 14],
        [24, 3.1, 46.6, 11],
        [21, 3, 51.6, 7],
        [28, 3, 51.6, 7],
        [12.9, 3.4, 65, 8],
        [-9.4, 5.2, 39.4, 8.5],
        [-12.4, 4.2, 35.8, 5],
      ].map((l) => new THREE.Vector4(l[0], l[1], -l[2], l[3])),
    },
    uTime: { value: 0 },
    uDraw: { value: 1 },
    uArr: { value: await arrivalTex(rest) },
    uNoise: { value: await noiseTex(rest) },
    uPaper: { value: await paperTex(rest) },
    uShadow: { value: sm.depthTexture },
    uSun: { value: sun },
    uRes: { value: new THREE.Vector2(W, H) },
    uShadowM: {
      value: new THREE.Matrix4()
        .set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
        .multiply(sc.projectionMatrix)
        .multiply(sc.matrixWorldInverse),
    },
  }
  {
    const [c, x] = cv(256, 256)
    x.textAlign = 'center'
    x.fillStyle = '#fff'
    x.font = '700 104px "Space Grotesk"'
    x.fillText('AWS', 128, 120)
    x.fillRect(38, 142, 180, 7)
    x.fillStyle = '#ffb347'
    x.font = '700 44px "Space Grotesk"'
    x.fillText('SBG × VIT', 128, 200)
    U.uHood.value = tex(c)
    U.uHood.value.generateMipmaps = true
  }
  let into = scene
  const lod = []
  const mat = (frag, o = {}) => {
    const m = new THREE.ShaderMaterial({
      uniforms: { ...U, ...o.u, uMap: { value: o.map ?? null }, uInk: { value: o.ink ?? null } },
      vertexShader: VERT,
      fragmentShader: COMMON + FRAG[frag],
      defines: o.def ?? {},
      side: o.side ?? THREE.FrontSide,
      transparent: !!o.tr,
    })
    if (o.tr) m.depthWrite = false
    return m
  }

  const add = (m) => {
    m.frustumCulled = false
    into.add(m)
    return m
  }

  // --- campus buildings ---
  await rest()
  const b = new Builder(),
    F = 3.5,
    H5 = 5 * F
  b.at(0.04)
  b.prism(SITE.A, 0, H5 + 0.9, COL.cream, { fac: (i, l) => (l > 6 ? 1 : 0), roof: COL.roof })
  const arcade = (p, q, floors = 5, dp = 2.6) => {
    // open corridor facade: columns, parapets, arches on the 4th level (photos 2, 3, 7)
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]),
      u = [(q[0] - p[0]) / L, (q[1] - p[1]) / L],
      o = [u[1], -u[0]],
      ang = Math.atan2(u[1], u[0]),
      at = (s, k) => [p[0] + u[0] * s + o[0] * k, p[1] + u[1] * s + o[1] * k],
      n = Math.round(L / 3.7),
      bay = L / n,
      N3 = V(o[0], 0, -o[1])
    b.quad(
      ...[
        [0, 0.05],
        [L, 0.05],
      ].flatMap(([s, k], i) => (i ? [V(at(s, k)[0], 0, -at(s, k)[1])] : [V(at(s, k)[0], 0, -at(s, k)[1])])),
      V(at(L, 0.05)[0], H5, -at(L, 0.05)[1]),
      V(at(0, 0.05)[0], H5, -at(0, 0.05)[1]),
      N3,
      COL.inner,
      2,
      [0, 0, n * 3.6, 0, n * 3.6, H5, 0, H5],
    )
    for (const s of [0.15, L - 0.15]) b.box(...at(s, -1.6), 0, 0.3, 3.3, H5, COL.cream, ang, { nobase: 1 })
    b.st = 1
    for (let f = 1; f <= floors; f++) {
      const m = at(L / 2, dp / 2 - 1.7)
      b.box(...m, f * F - 0.3, L, dp + 3.4, 0.3, COL.slab, ang, { w: 0, under: 1 })
      const r = at(L / 2, dp)
      b.box(...r, f * F - 0.32, L, 0.28, f === floors ? 1.5 : 1.25, COL.white, ang, { w: 0.9, under: 1 })
    }
    for (let i = 0; i <= n; i++)
      b.box(...at(i * bay, dp - 0.02), 0, 0.55, 0.5, H5, COL.cream, ang, { w: 0.9, nobase: 1 })
    b.st = 2
    const r = (bay - 0.75) / 2,
      y0 = 3 * F + 0.9,
      y1 = 4 * F - 0.3,
      cy = y1 - r - 0.18
    for (let i = 0; i < n; i++) {
      const s = (i + 0.5) * bay,
        P = (a, y) => {
          const w = at(s + a, dp + 0.02)
          return V(w[0], y, -w[1])
        }
      let pv = null
      for (let k = 0; k <= 12; k++) {
        const t = (Math.PI * k) / 12,
          a = -Math.cos(t) * r,
          y = Math.max(y0, cy + Math.sin(t) * r)
        if (pv) {
          b.quad(P(pv[0], pv[1]), P(a, y), P(a, y1), P(pv[0], y1), N3, COL.white)
          b.line(P(pv[0], pv[1]), P(a, y), 0.8)
        }
        pv = [a, y]
      }
    }
    b.st = 0
  }
  arcade([-46, 81], [-3, 87.2])
  arcade([-85, 43], [-48.5, 78.8])
  arcade([-93, 16], [-93, 38])
  b.st = 2
  for (let i = 0; i < 13; i++) {
    const k = -46 + i * 6
    b.box(k, 91.5 + (k + 46) * 0.125, H5 + 1.5, 4.6, 5.5, 0.3, COL.solar, 0.14, { w: 0.6 })
  }
  // stair tower + lift shaft + entrance canopy beside the arena (photo 3)
  b.at(0.14)
  b.prism(SITE.tower, 0, 25, COL.cream, { roof: COL.roof })
  for (let f = 1; f < 7; f++)
    b.box(3.2, 74.65, f * F - 1.6, 2.4, 0.5, 1.6, COL.glass, -0.18, { w: 0.8, under: 1 })
  b.box(6.8, 72.6, 0, 2.6, 3.4, 19, hex(0xb9c4da), -0.1, { w: 1 })
  b.box(2.5, 71.3, 4.1, 8, 5, 0.5, COL.white, -0.14, { under: 1 })
  b.box(-0.8, 70, 0, 0.5, 0.5, 4.1, COL.cream)
  b.box(5.6, 69.2, 0, 0.5, 0.5, 4.1, COL.cream)
  b.at(0.2)
  b.prism(SITE.arena, 0, 13, COL.arena, { roof: COL.roof, w: 1.3 })
  for (let i = 0; i <= 5; i++) {
    const t = i / 5
    b.box(8 + 26 * t, 66.85 + 3.5 * t, i === 1 ? 4.6 : 0, 0.7, 0.5, i === 1 ? 8.7 : 13.3, COL.white, 0.134, {
      w: 0.9,
    })
  }
  b.box(20, 79, 13, 14, 10, 1.6, COL.roof, 0.134)
  // main block facing the lawn + library stem
  b.at(0.1)
  const H6 = 6 * F
  b.prism(SITE.B1, 0, H6 + 0.9, COL.cream, {
    fac: (i, l) => (i === 3 ? 6 : l > 30 ? 1 : 0),
    roof: COL.white,
    w: 1.2,
  })
  b.prism(SITE.B2, 0, H5 + 0.6, COL.cream, { fac: (i, l) => (l > 9 ? 1 : 0), roof: COL.white, w: 1.2 })
  b.st = 1
  const ledges = (p, q, fl) => {
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]),
      u = [(q[0] - p[0]) / L, (q[1] - p[1]) / L],
      o = [u[1], -u[0]],
      a = Math.atan2(u[1], u[0]),
      n = Math.round(L / 6.4)
    for (let f = 0; f < fl; f++)
      b.box(
        (p[0] + q[0]) / 2 + o[0] * 0.4,
        (p[1] + q[1]) / 2 + o[1] * 0.4,
        f * F + 2.75,
        L,
        0.9,
        0.22,
        COL.white,
        a,
        { w: 0.8, under: 1 },
      )
    for (let i = 0; i <= n; i++)
      b.box(
        p[0] + (u[0] * L * i) / n + o[0] * 0.4,
        p[1] + (u[1] * L * i) / n + o[1] * 0.4,
        0,
        0.45,
        0.85,
        H5 + 1.7,
        COL.white,
        a,
        { w: 0.9 },
      )
  }
  {
    // road side of the long block, from the photos: windows and vent rows between continuous ledges
    const L = 60.01,
      u = [-60 / L, 1 / L],
      o = [u[1], -u[0]],
      a = Math.atan2(u[1], u[0]),
      at = (s, k) => [46 + u[0] * s + o[0] * k, 33 + u[1] * s + o[1] * k]
    for (let f = 0; f < 6; f++) {
      const l = f ? L : 52.5
      b.box(...at(l / 2, 0.22), f * F + 0.52 * F, l, 0.46, 0.2, COL.white, a, { w: 0.7, under: 1 })
      b.box(...at(L / 2, 0.38), (f + 1) * F - 0.12, L, 0.8, 0.22, COL.white, a, { w: 0.8, under: 1 })
    }
    for (let i = 0; i <= 17; i++)
      b.box(...at((L * i) / 17, 0.26), 0, 0.5, 0.56, H6 + 1.6, COL.white, a, { w: 0.8 })
  }
  ledges([-14, 23], [5, 22.7], 6)
  ledges([5, 22], [5, -42], 5)
  ledges([19, -42], [20, 22], 5)
  b.box(30.6, 33.6, 0, 3.4, 1.3, H6 + 1.4, COL.blue, -0.017, { fac: 5 })
  b.box(11, 27, H6 + 1, 7, 7, 3, COL.cream, 0, { fac: 0 })
  b.box(11, 27, H6 + 4, 5, 5, 2.4, COL.white)
  b.box(30, 28, H6 + 1, 9, 6, 2.6, COL.cream)
  for (const n of [12, -12])
    for (let k = 0; k < 4; k++)
      b.box(1.4 + k * 0.8, n, 0, 5 - k * 1.1, 7, 0.3 + k * 0.3, COL.stone, 0, { w: 0.7 })
  b.box(3.6, 0, 3.4, 3.6, 13, 0.5, COL.white, 0, { under: 1 })
  b.at(0.24)
  b.prism(SITE.C, 0, 4 * F + 0.8, hex(0xeedcc4), { fac: (i, l) => (l > 13 ? 1 : 0), roof: COL.roof, w: 1.1 })
  b.at(0.28)
  b.prism(SITE.D, 0, 5 * F + 1, hex(0xdcd6e4), {
    fac: (i, l) => (l > 6 ? 1 : 0),
    roof: hex(0xcfc6d8),
    w: 1.1,
  })
  for (let i = 0; i < 5; i++)
    b.box(56 + i * 6.6, 64 + i * 0.8, H5 + 1.4, 5, 5, 0.3, COL.solar, 0.12, { w: 0.6 })
  b.at(0.4)
  b.prism(SITE.canteen, 0, 4.2, hex(0xf2c58b), { fac: 4, roof: hex(0x4f86c6) })
  b.prism(SITE.fruit, 0, 3.4, hex(0x3f8fd0), { roof: COL.tin })
  // --- new seminar hall entrance, from the photos: VI wall, wooden doors, west stairs, ramp on the east side ---
  await rest()
  const WOOD = hex(0x8a4a2c),
    IRON = hex(0x2a2733),
    YEL = hex(0xf0ac1c),
    KHA = hex(0xcfc9a0),
    P3 = (e, y, n) => V(e, y, -n)
  b.at(0.1)
  b.box(-9.2, 37.25, 0, 4, 0.3, 4.6, COL.white)
  b.box(-9.6, 35.7, 4.6, 5.8, 3.7, 0.36, KHA, 0, { under: 1 })
  b.box(-9.2, 35.6, 0, 4, 3, 1.5, COL.granite)
  b.box(-10.4, 36.98, 1.5, 0.24, 0.26, 3.1, COL.cream)
  b.box(-10.4, 35.6, 4.2, 0.24, 3, 0.4, COL.cream)
  b.box(-7.5, 35.6, 1.5, 0.12, 2.8, 3.1, WOOD)
  for (let i = 0; i < 8; i++)
    b.box(-11.35 - i * 0.3, 35.55, 0, 0.3, 2.7, 1.5 - (i + 1) * 0.1667, hex(0x5d6a78), 0, { w: 0.6 })
  for (const y of [0.55, 1]) b.beam(P3(-11.2, 1.5 + y, 36.85), P3(-13.7, 0.1 + y, 36.85), 0.06, IRON)
  for (let i = 0; i <= 9; i++) {
    const e = -11.2 - i * 0.278,
      y = 1.5 - i * 0.155
    b.beam(P3(e, y, 36.85), P3(e, y + 1, 36.85), 0.035, IRON)
  }
  b.face(
    [P3(-7.2, 1.5, 34.2), P3(-7.2, 1.5, 36.9), P3(7, 0.05, 36.9), P3(7, 0.05, 34.2)],
    V(0, 1, 0),
    COL.granite,
  )
  b.face([P3(-7.2, 0, 36.9), P3(-7.2, 1.5, 36.9), P3(7, 0.05, 36.9), P3(7, 0, 36.9)], V(0, 0, -1), COL.cream)
  b.line(P3(-7.2, 1.5, 36.9), P3(7, 0.05, 36.9))
  for (const y of [0.12, 1]) b.beam(P3(-7.2, 1.5 + y, 36.86), P3(7, 0.05 + y, 36.86), 0.06, IRON)
  for (let i = 0; i <= 47; i++) {
    const e = -7.2 + i * 0.302,
      y = 1.5 - i * 0.0308
    b.beam(P3(e, y, 36.86), P3(e, y + 1, 36.86), i % 6 ? 0.03 : 0.06, IRON)
  }
  for (const [e0, n0, e1, n1] of [
    [-15.2, 39.6, -11.6, 40.2],
    [-6.4, 38.6, -3.4, 38.2],
  ]) {
    for (const y of [0.35, 1]) b.beam(P3(e0, y, n0), P3(e1, y, n1), 0.07, YEL)
    for (const t of [0, 0.5, 1])
      b.beam(
        P3(e0 + (e1 - e0) * t, 0, n0 + (n1 - n0) * t),
        P3(e0 + (e1 - e0) * t, 1, n0 + (n1 - n0) * t),
        0.06,
        YEL,
      )
  }
  b.box(23.6, 34.6, 0, 3.6, 0.3, 4.4, COL.white)
  b.box(23.6, 34.2, 4.4, 4.4, 1.6, 0.3, KHA, 0, { under: 1 }) // the second entrance further along
  // LED board over the arena's wooden door
  {
    const A = Math.atan2(3.5, 26),
      c = Math.cos(A),
      q = Math.sin(A),
      at = (s, k) => [8 + c * s + q * k, 67 + q * s - c * k]
    b.at(0.2)
    b.box(...at(4.3, 0.8), 4.5, 7.2, 1.7, 4.9, COL.lamp, A, { under: 1 })
    b.box(...at(8.6, 0.8), 0, 1.3, 1.9, 11.2, hex(0xb4bac8), A)
    b.box(...at(4.6, 0.12), 0.3, 2.6, 0.2, 3, WOOD, A)
    b.box(...at(4.6, 0.6), 0, 3.6, 1.2, 0.3, COL.stone, A)
    b.box(...at(1.1, 0.5), 0, 0.6, 0.9, 4.5, COL.cream, A)
  }
  // old seminar hall door: position is a guess until there are photos
  // --- fruit canteen stall ---
  await rest()
  b.at(0.4)
  const TEAL = hex(0x1f8f86),
    CRE = hex(0xfff0d2),
    ORG = hex(0xff7a35)
  b.box(24, 49.4, 0, 13, 0.9, 1.06, TEAL)
  b.box(24, 49.4, 1.06, 13.3, 1.2, 0.1, CRE)
  b.box(24, 51.2, 3.35, 14.6, 4.9, 0.2, hex(0x5b3a6a), 0, { under: 1 })
  for (const e of [17.2, 30.8]) b.box(e, 49, 0, 0.22, 0.22, 3.35, CRE)
  for (let i = 0; i < 18; i++) {
    const e0 = 16.7 + i * 0.811,
      e1 = e0 + 0.811,
      col = i % 2 ? CRE : ORG
    b.face(
      [P3(e0, 3.45, 48.8), P3(e1, 3.45, 48.8), P3(e1, 2.75, 47.3), P3(e0, 2.75, 47.3)],
      V(0, 0.9, 0.42),
      col,
    )
    b.face(
      [P3(e0, 3.4, 48.8), P3(e1, 3.4, 48.8), P3(e1, 2.7, 47.3), P3(e0, 2.7, 47.3)],
      V(0, -0.9, -0.42),
      col,
    )
    b.face(
      [P3(e0, 2.75, 47.3), P3(e1, 2.75, 47.3), P3(e1, 2.45, 47.28), P3(e0, 2.45, 47.28)],
      V(0, 0, 1),
      col,
    )
    b.line(P3(e0, 2.45, 47.27), P3(e1, 2.45, 47.27), 0.8)
  }
  b.line(P3(16.7, 3.45, 48.8), P3(31.3, 3.45, 48.8))
  b.box(24, 49.4, 3.6, 10, 0.3, 1.9, hex(0x6b1a4a))
  b.box(24, 53.45, 1.1, 13.4, 0.3, 2.2, hex(0x7a2348))
  for (const y of [1.55, 2.2]) b.box(24, 53.1, y, 12.6, 0.5, 0.06, CRE)
  for (const e of [17, 31]) b.box(e, 43.6, 0, 0.16, 0.16, 4.4, hex(0x5a3a34))
  const CR = []
  for (const [e, n, y] of [
    [18.4, 49.4, 1.16],
    [19.9, 49.4, 1.16],
    [21.4, 49.4, 1.16],
    [26.8, 49.4, 1.16],
    [28.3, 49.4, 1.16],
    [29.7, 49.4, 1.16],
    [17.4, 47.2, 0.5],
    [30.8, 47.2, 0.5],
    [31.9, 47.4, 0.0],
    [16.3, 47.4, 0.0],
  ]) {
    if (y === 0.5) b.box(e, n, 0, 1.1, 0.8, 0.5, hex(0xb9793c))
    b.box(e, n, y, 1.2, 0.8, 0.26, hex(0xc98a4a), 0, { w: 0.7 })
    CR.push([e, n, y + 0.28])
  }
  b.at(0.46)
  for (const [e, n, a] of [
    [-26, 79.4, 0.14],
    [-17, 80.4, 0.14],
    [-34, 78.2, 0.14],
  ]) {
    b.box(e, n, 0, 3, 1.1, 1, COL.granite, a)
    b.box(e + 0.2, n - 1.6, 0, 3, 0.6, 0.55, COL.granite, a)
    b.box(e - 0.2, n + 1.6, 0, 3, 0.6, 0.55, COL.granite, a)
  }
  b.box(-3, 63, 0, 2.6, 2.6, 0.5, COL.white)
  b.box(-3, 63, 0.5, 1.8, 1.8, 0.5, COL.white)
  b.box(-3, 63, 1, 0.12, 0.12, 9, COL.lamp, 0, { w: 0 })
  b.line(V(-3, 1, -63), V(-3, 10, -63), 0.8)
  for (const [e, n] of [
    [-34, 71],
    [-20, 71.5],
    [-6, 71],
    [-1, 42.6],
    [-47, 36],
    [30, 45],
  ]) {
    b.box(e, n, 0, 0.2, 0.2, 8, COL.steel, 0, { w: 0 })
    b.line(V(e + 0.1, 0, -n), V(e + 0.1, 8, -n), 0.7)
    for (const s of [-1, 1]) {
      b.box(e + s * 0.8, n, 7.95, 1.7, 0.12, 0.12, COL.steel, 0, { w: 0 })
      b.box(e + s * 1.9, n, 7.93, 0.95, 0.36, 0.16, hex(0x5a4a6a), 0, { w: 0 })
    }
  }
  // --- neighbourhood: real footprints first, then simple filler blocks off the roads ---
  await rest()
  const camp = [
      [-116, 62],
      [-116, -36],
      [-56, -34],
      [-52, -88],
      [30, -76],
      [58, -14],
      [96, 44],
      [104, 78],
      [104, 112],
      [92, 119],
      [-62, 103],
    ],
    cc = [0xf4d9c0, 0xe7b9a8, 0xd9cbe0, 0xf6e7c8, 0xc9d8d2, 0xe9c78f, 0xf0c6cf].map(hex),
    rf = [0xd9c8bc, 0x6fa6cf, 0xe3d3c4, 0xc98a6a].map(hex)
  for (const P of osm.buildings) {
    await rest()
    b.at(0.02 + 0.46 * Math.min(1, Math.hypot(...P[0]) / 440)).prism(P, 0, rr(6, 13), pick(cc), {
      fac: 4,
      roof: pick(rf),
      w: 0.7,
      nobase: 1,
    })
  }
  const cen = osm.buildings.map((P) =>
    P.reduce((a, p) => [a[0] + p[0] / P.length, a[1] + p[1] / P.length], [0, 0]),
  )
  for (let e = -440; e < 440; e += 19)
    for (let n = -400; n < 420; n += 18) {
      await rest()
      const p = [e + rr(-3, 3), n + rr(-3, 3)]
      if (Math.hypot(...p) > 430 || R() < 0.16 || inside(p, camp) || near(p, [...camp, camp[0]]) < 9) continue
      if (osm.roads.some((r) => near(p, r[1]) < 10)) continue
      if (cen.some((c) => Math.hypot(c[0] - p[0], c[1] - p[1]) < 17)) continue
      b.at(0.02 + (0.46 * Math.hypot(...p)) / 440).box(
        ...p,
        0,
        rr(9, 14),
        rr(8, 13),
        R() < 0.08 ? rr(18, 30) : rr(3.5, 12),
        pick(cc),
        rr(-0.12, 0.12),
        { fac: 4, roof: pick(rf), w: 0.7, nobase: 1 },
      )
    }
  add(b.mesh(mat('static', { def: { STATIC: 1 } })))

  // --- ink lines: one instanced draw call, hand wobble in the vertex shader ---
  await rest()
  const lines = (b, o = {}) => {
    const lg = new THREE.InstancedBufferGeometry(),
      cn = [],
      ix = []
    for (let i = 0; i <= 5; i++) cn.push(i / 5, -1, 0, i / 5, 1, 0)
    for (let i = 0; i < 5; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2)
    lg.setAttribute('position', new THREE.Float32BufferAttribute(cn, 3))
    lg.setIndex(ix)
    lg.instanceCount = b.L.length
    lg.setAttribute(
      'aA',
      new THREE.InstancedBufferAttribute(new Float32Array(b.L.flatMap((l) => l[0].toArray())), 3),
    )
    lg.setAttribute(
      'aB',
      new THREE.InstancedBufferAttribute(new Float32Array(b.L.flatMap((l) => l[1].toArray())), 3),
    )
    lg.setAttribute(
      'aS',
      new THREE.InstancedBufferAttribute(new Float32Array(b.L.flatMap((l) => [R(), l[2]])), 2),
    )
    lg.setAttribute(
      'aG',
      new THREE.InstancedBufferAttribute(new Float32Array(b.L.flatMap((l) => [l[3], l[4]])), 2),
    )
    const lm = new THREE.ShaderMaterial({
      uniforms: { ...U, ...o.u, uMap: { value: null }, uInk: { value: null } },
      defines: o.def ?? {},
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      vertexShader: `
attribute vec3 aA,aB; attribute vec2 aS,aG; uniform float uDraw,uGrow;
float rise(float t0,float st){ float s=clamp((uGrow-t0-st*.10)/.26,0.,1.)*9.2, f=floor(s); return 3.5*(f+smoothstep(0.,.7,s-f)); } uniform vec2 uRes; varying vec3 vW,vN,vC; varying vec2 vUv; varying float vF;
void main(){ float dr=clamp(uDraw*2.2-aS.x*1.2,0.,1.); vec3 dir=normalize(aB-aA); vec3 a=aA,b=aB; float gy=rise(aG.x,aG.y)+.06; a.y=min(a.y,gy); b.y=min(b.y,gy); if(distance(a,b)<.03||(aG.y>.5&&gy<.1)){gl_Position=vec4(2.,2.,2.,1.);return;} a-=dir*.22; b+=dir*.22; b=mix(a,b,dr); vec3 va=(viewMatrix*vec4(a,1.)).xyz,vb=(viewMatrix*vec4(b,1.)).xyz; const float N=-.6;
 if(va.z>N&&vb.z>N||dr<=0.){gl_Position=vec4(2.,2.,2.,1.);return;} if(va.z>N) va=mix(vb,va,(N-vb.z)/(va.z-vb.z)); if(vb.z>N) vb=mix(va,vb,(N-va.z)/(vb.z-va.z));
 vec3 v=mix(va,vb,position.x); vW=mix(a,b,position.x); float ds=-v.z; vec4 ca=projectionMatrix*vec4(va,1.),cb=projectionMatrix*vec4(vb,1.),c=projectionMatrix*vec4(v*.9965,1.); vec2 d=(cb.xy/cb.w-ca.xy/ca.w)*uRes; float L=length(d); d=L>.001?d/L:vec2(1.,0.); vec2 n=vec2(-d.y,d.x);
 float sc=uRes.y/1080., wd=aS.y*clamp(75./ds,.55,2.1)*1.15*sc, wb=(sin(position.x*7.+aS.x*60.)*.8+sin(position.x*3.1+aS.x*91.)*.9)*min(1.,L/90.)*sc*clamp(60./ds,.5,1.6);
 c.xy+=n*(position.y*wd+wb)*2./uRes*c.w; gl_Position=c; vF=ds; vUv=position.xy; vN=vec3(0.); vC=vec3(aS,0.); }`,
      fragmentShader:
        COMMON +
        `void main(){ vec4 a=texture2D(uNoise,vW.xz*.013+vW.y*.01); float k=smoothstep(0.,1.,flood(vW,a.r));
#ifdef ROOM
 k=1.;
#endif
 float g=texture2D(uNoise,gl_FragCoord.xy*.011).b; float al=mix(.62+.5*g,.86,k)*(1.-smoothstep(150.,520.,vF)*.9); gl_FragColor=vec4(mix(INK,PLUM,k),min(1.,al)*(1.-smoothstep(.75,1.,abs(vUv.y))*.5)); }`,
    })
    if (b.L.length > 200)
      ACT.crowds(lg, 64, (q, end) => b.L[q][end ? 1 : 0].toArray(), 0.6).forEach(
        (g) => (add(new THREE.Mesh(g, lm)).frustumCulled = true),
      )
    else add(new THREE.Mesh(lg, lm))
  }
  lines(b)

  // --- ground, sky, murals ---
  await rest()
  const [gc, gi] = groundTex(osm, new Uint8Array(await asset('soil.bin'))),
    gm = new THREE.Mesh(
      new THREE.PlaneGeometry(2400, 2400).rotateX(-Math.PI / 2),
      mat('ground', { map: gc, ink: gi }),
    )
  add(gm)
  const sky = add(
    new THREE.Mesh(
      new THREE.SphereGeometry(1500, 24, 16),
      new THREE.ShaderMaterial({
        uniforms: { ...U, uMap: { value: null }, uInk: { value: null } },
        side: THREE.BackSide,
        depthWrite: false,
        vertexShader: `varying vec3 vD,vW,vN,vC; varying vec2 vUv; varying float vF; void main(){ vD=position; vW=position; vN=vC=vec3(0.); vUv=vec2(0.); vF=0.; gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);${' gl_Position.z=gl_Position.w*.999999;'} }`,
        fragmentShader: COMMON + SKY,
      }),
    ),
  )
  sky.renderOrder = 5
  gm.renderOrder = 4 // drawn last, only where nothing covers it
  const mural = (c, p, q, y0, y1, off = 0.35) => {
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]),
      n = [(q[1] - p[1]) / L, -(q[0] - p[0]) / L],
      P = (e, y) => [e[0] + n[0] * off, y, -(e[1] + n[1] * off)],
      g = new THREE.BufferGeometry()
    g.setAttribute(
      'position',
      new THREE.Float32BufferAttribute([...P(p, y0), ...P(q, y0), ...P(q, y1), ...P(p, y1)], 3),
    )
    g.setAttribute(
      'normal',
      new THREE.Float32BufferAttribute(
        [0, 1, 2, 3].flatMap(() => [n[0], 0, -n[1]]),
        3,
      ),
    )
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 1, 0, 0, 0], 2))
    g.setIndex([0, 1, 2, 0, 2, 3])
    const t = tex(c)
    t.generateMipmaps = true
    add(new THREE.Mesh(g, mat('mural', { map: t, tr: 1 })))
  }
  await rest()
  mural(murals.arena(), [18.2, 68.37], [33.2, 70.39], 2.4, 9.2, 0.75)
  const panel = (c, p, q, y0, y1, off = 0.1, glow = 0, o = {}) => {
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]),
      n = [(q[1] - p[1]) / L, -(q[0] - p[0]) / L],
      P = (e, y) => [e[0] + n[0] * off, y, -(e[1] + n[1] * off)],
      g = new THREE.BufferGeometry()
    g.setAttribute(
      'position',
      new THREE.Float32BufferAttribute([...P(p, y0), ...P(q, y0), ...P(q, y1), ...P(p, y1)], 3),
    )
    g.setAttribute(
      'normal',
      new THREE.Float32BufferAttribute(
        [0, 1, 2, 3].flatMap(() => [n[0], 0, -n[1]]),
        3,
      ),
    )
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 1, 0, 0, 0], 2))
    g.setIndex([0, 1, 2, 0, 2, 3])
    const t = tex(c)
    t.generateMipmaps = true
    t.anisotropy = 8
    const m = mat('panel', { map: t, tr: 1, ...o })
    m.uniforms.uGlow = { value: glow }
    m.side = THREE.DoubleSide
    return add(new THREE.Mesh(g, m))
  }
  await rest()
  panel(murals.vi(), [-7.2, 37.4], [-11.2, 37.4], 0, 4.6, 0.02, 0)
  await rest()
  panel(murals.plate('NEW SEMINAR HALL', '2005'), [-11.35, 33.95], [-13.55, 33.99], 3.62, 4.42, 0.62, 0.3)
  await rest()
  panel(murals.vi(), [25.4, 34.75], [21.8, 34.75], 0, 4.4, 0.02, 0)
  await rest()
  {
    const A = Math.atan2(3.5, 26),
      c = Math.cos(A),
      q = Math.sin(A),
      at = (s, k) => [8 + c * s + q * k, 67 + q * s - c * k]
    panel(signs.led(events), at(1, 1.65), at(7.6, 1.65), 4.8, 9.1, 0.04, 0.95)
    panel(
      murals.plate('OLD SEMINAR HALL', 'SHARAD ARENA'),
      at(2.95, 0.3),
      at(6.25, 0.3),
      3.36,
      4.46,
      0.02,
      0.55,
    )
  }
  await rest()
  panel(murals.fruit(), [19, 49.25], [29, 49.25], 3.62, 5.48, 0.04, 0.85)
  await rest()
  panel(murals.food(), [17.5, 48.95], [30.5, 48.95], 0.04, 1.04, 0.03, 0.25)
  await rest()
  panel(signs.menu(events), [22.4, 53.2], [25.6, 53.2], 0.92, 2.31, 0.5, 0.8)
  await rest()
  mural(murals.build(), [-14, 34], [-14, 23], 1.5, 17.4)
  await rest()
  mural(murals.hello(), [-87, -14], [-87, -25], 1.5, 12.5)
  await rest()
  mural(murals.sign(), [-1.9, 69.4], [6.1, 68.28], 4.75, 6.25, 0.15)

  // --- plants ---
  await rest()
  const cg = (() => {
    const p = [],
      n = [],
      u = [],
      q = new THREE.Quaternion(),
      v = V(0, 0, 0)
    for (let i = 0; i < 46; i++) {
      const y = 1 - ((i + 0.5) / 46) * 1.75,
        r = Math.sqrt(Math.max(0, 1 - y * y)),
        a = i * 2.39996,
        c = V(Math.cos(a) * r, y * 0.8, Math.sin(a) * r).multiplyScalar(rr(0.62, 0.92))
      q.setFromEuler(new THREE.Euler(rr(-1.2, 1.2), rr(0, 6.28), rr(0, 6.28)))
      const s = rr(0.52, 0.72)
      for (const k of [0, 1, 2, 0, 2, 3]) {
        const [a1, b1] = [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ][k]
        v.set(a1 * s, b1 * s, 0)
          .applyQuaternion(q)
          .add(c)
        p.push(v.x, v.y, v.z)
        const m = c.clone().multiplyScalar(1.4).add(v).normalize()
        n.push(m.x, m.y, m.z)
        u.push((a1 + 1) / 2, (b1 + 1) / 2)
      }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2))
    return g
  })()
  const fg = (() => {
    const p = [],
      n = [],
      u = []
    for (let f = 0; f < 15; f++) {
      const a = (f / 15) * 6.283 + rr(-0.15, 0.15),
        up = f % 3 === 0 ? 0.75 : rr(0.15, 0.5),
        pt = (t) => [t * 0.98, up * t * 1.15 - t * t * (up * 0.55 + 0.62)],
        c = Math.cos(a),
        s = Math.sin(a)
      for (let k = 0; k < 5; k++) {
        const [t0, t1] = [k / 5, (k + 1) / 5],
          A = pt(t0),
          B = pt(t1),
          w = 0.2,
          P = (q, sd2) => [q[0] * c - sd2 * w * s, q[1] - Math.abs(sd2) * 0.05, q[0] * s + sd2 * w * c]
        for (const [q, sd2, t] of [
          [A, -1, t0],
          [B, -1, t1],
          [B, 1, t1],
          [A, -1, t0],
          [B, 1, t1],
          [A, 1, t0],
        ]) {
          p.push(...P(q, sd2))
          n.push(c * 0.4, 0.9, s * 0.4)
          u.push(t, sd2 / 2 + 0.5)
        }
      }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2))
    return g
  })()
  const foot = [SITE.A, SITE.B1, SITE.B2, SITE.C, SITE.D, SITE.arena, SITE.tower, SITE.canteen, SITE.fruit],
    T = [],
    Pm = [],
    green = [0x8f9a35, 0x6f8a34, 0xa8a13a, 0x5d7d3c, 0xc29a35].map(hex)
  const tree = (e, n, r, h, c = pick(green)) => T.push([e, n, r, h, c]),
    palm = (e, n, h) => Pm.push([e, n, h])
  for (let i = 0; i < 6; i++)
    tree(
      -35 + i * 6.3,
      70.6 + (i % 2) * 0.5,
      rr(1.5, 2),
      3.6,
      pick([hex(0xb9b36a), hex(0xd9a0a8), hex(0xa8b05a)]),
    ) // champa trees along the lawn path
  tree(-4.6, 41.6, 1.9, 4.2, hex(0x5f8240))
  tree(36.6, 51, 3.8, 6.6, hex(0x4f7a3c))
  tree(-34, 49, 1.9, 1.9, hex(0x4e7a3a))
  for (const e of [39, 43]) palm(e, 36.8, rr(4, 5))
  for (const [e, n, h] of [
    [-8, 78.6, 9.5],
    [-14, 77.6, 9],
    [-40, 77.5, 9],
    [36.5, 63, 8],
  ])
    palm(e, n, h)
  const fill = async (n, P, r0, r1, clear) => {
    let k = 0,
      tr = 0
    const xs = P.map((p) => p[0]),
      ns = P.map((p) => p[1])
    while (k < n && tr++ < n * 40) {
      await rest()
      const p = [rr(Math.min(...xs), Math.max(...xs)), rr(Math.min(...ns), Math.max(...ns))],
        r = rr(r0, r1)
      if (
        !inside(p, P) ||
        foot.some((f) => inside(p, f) || near(p, [...f, f[0]]) < r + 1.2) ||
        near(p, [
          [-29, 46],
          [-38, 15],
          [-66, -30],
        ]) < 9 ||
        near(p, [
          [-38, 15],
          [4, -8],
        ]) < 8 ||
        PATHS.some((q) => near(p, q[1]) < r * 0.6 + clear) ||
        T.some((t) => Math.hypot(t[0] - p[0], t[1] - p[1]) < (t[2] + r) * 0.72)
      )
        continue
      tree(...p, r, r * rr(1.3, 1.7) + 1.2)
      k++
    }
  }
  await fill(
    20,
    [
      [-72, 69],
      [-84, 48],
      [-58, 50],
      [-46, 58],
      [-46, 74],
      [-54, 76],
    ],
    2.4,
    3.8,
    5,
  )
  await fill(
    13,
    [
      [-50, 32],
      [-50, -50],
      [-8, -50],
      [-10, 8],
      [-26, 14],
      [-28, 34],
    ],
    2.4,
    3.8,
    7,
  )
  await fill(
    26,
    [
      [-52, -30],
      [-48, -84],
      [28, -74],
      [28, -20],
      [52, -8],
      [92, 46],
      [60, 56],
      [36, 44],
      [36, 18],
      [22, 18],
      [22, -46],
      [-6, -52],
    ],
    2.4,
    4,
    5,
  )
  await fill(
    14,
    [
      [-110, -24],
      [-112, 14],
      [-88, 14],
      [-90, -10],
    ],
    1.5,
    2.4,
    5,
  )
  for (let i = 0, t = 0; i < 210 && t < 9000; t++) {
    await rest()
    const p = [rr(-330, 330), rr(-300, 320)]
    if (
      inside(p, camp) ||
      osm.roads.every((r) => near(p, r[1]) > 9) ||
      osm.roads.some((r) => near(p, r[1]) < 5)
    )
      continue
    tree(...p, rr(2.2, 4), rr(4, 6))
    i++
  }
  const inst = (g, m, N, f) => {
    if (!g.index && g.attributes.position.count > 60) ACT.weld(g)
    const o = new THREE.InstancedMesh(g, m, N),
      M = new THREE.Object3D(),
      c = new THREE.Color()
    for (let i = 0; i < N; i++) {
      M.rotation.set(0, 0, 0)
      M.scale.setScalar(1)
      c.setRGB(...f(M, i))
      M.updateMatrix()
      o.setMatrixAt(i, M.matrix)
      o.setColorAt(i, c)
    }
    if (N < 60) {
      add(o)
      o.frustumCulled = !m.defines.DRIFT
      return o
    } // big crowds are split by place, so what is behind you is skipped
    const e = o.instanceMatrix.array,
      xs = []
    let R0 = 0
    for (let i = 0; i < N; i++) {
      xs.push(i)
      R0 = Math.max(R0, Math.hypot(e[i * 16 + 12], e[i * 16 + 14]))
    }
    const cell = R0 > 500 ? 1500 : R0 > 150 ? 190 : 48,
      C = new Map()
    for (const i of xs) {
      const k = Math.round(e[i * 16 + 12] / cell) + '|' + Math.round(e[i * 16 + 14] / cell)
      if (C.has(k)) C.get(k).push(i)
      else C.set(k, [i])
    }
    for (const L of C.values()) {
      const q = new THREE.InstancedMesh(g, m, L.length)
      L.forEach((i, j) => {
        q.instanceMatrix.array.set(e.subarray(i * 16, i * 16 + 16), j * 16)
        o.getColorAt(i, c)
        q.setColorAt(j, c)
      })
      add(q)
      q.computeBoundingSphere()
      q.boundingSphere.radius += m.defines.DRIFT ? 6 : 1
      q.frustumCulled = true
    }
    return o
  }
  const lt = leafTex(),
    ft = frondTex(),
    ds = THREE.DoubleSide
  // recursive branching: trunk -> 3 limbs -> 3 boughs -> 3 twigs, leaves at the tips. aQ = where a vertex sprouts from + birth order
  const sprout = (lean, spread, cards, size, depth0 = 3) => {
    const W = { p: [], n: [], q: [] },
      Lf = { p: [], n: [], u: [], q: [] },
      up = V(0, 1, 0),
      Qn = new THREE.Quaternion(),
      tmp = V(0, 0, 0)
    const go = (a, d, len, rad, depth, ord) => {
      const b2 = a.clone().addScaledVector(d, len),
        X = V(1, 0.02, 0.1).cross(d).normalize(),
        Y = d.clone().cross(X),
        ring = (c, r) =>
          [0, 1, 2, 3, 4].map((i) => {
            const t = (i / 5) * 6.283
            return [
              c
                .clone()
                .addScaledVector(X, Math.cos(t) * r)
                .addScaledVector(Y, Math.sin(t) * r),
              X.clone().multiplyScalar(Math.cos(t)).addScaledVector(Y, Math.sin(t)),
            ]
          }),
        A = ring(a, rad),
        B2 = ring(b2, rad * 0.66)
      for (let i = 0; i < 5; i++) {
        const j = (i + 1) % 5
        for (const v of [A[i], A[j], B2[j], A[i], B2[j], B2[i]]) {
          W.p.push(...v[0].toArray())
          W.n.push(...v[1].toArray())
          W.q.push(...a.toArray(), ord)
        }
      }
      if (!depth) {
        for (let c = 0; c < cards; c++) {
          Qn.setFromEuler(new THREE.Euler(rr(-1.3, 1.3), rr(0, 6.28), rr(0, 6.28)))
          const s = size * rr(0.8, 1.2),
            o = V(rr(-1, 1), rr(-0.4, 0.8), rr(-1, 1))
              .multiplyScalar(size * 0.55)
              .add(b2)
          for (const k of [0, 1, 2, 0, 2, 3]) {
            const [u, v] = [
              [-1, -1],
              [1, -1],
              [1, 1],
              [-1, 1],
            ][k]
            tmp
              .set(u * s, v * s, 0)
              .applyQuaternion(Qn)
              .add(o)
            Lf.p.push(...tmp.toArray())
            Lf.n.push(
              ...tmp
                .clone()
                .sub(V(0, 1.1, 0))
                .normalize()
                .toArray(),
            )
            Lf.u.push((u + 1) / 2, (v + 1) / 2)
            Lf.q.push(...b2.toArray(), 0.92)
          }
        }
        return
      }
      const az = rr(0, 6.28)
      for (let i = 0; i < 3; i++) {
        const t = az + i * 2.094 + rr(-0.35, 0.35),
          sp = spread * rr(0.75, 1.2),
          nd = d
            .clone()
            .multiplyScalar(Math.cos(sp))
            .addScaledVector(X, Math.cos(t) * Math.sin(sp))
            .addScaledVector(Y, Math.sin(t) * Math.sin(sp))
            .addScaledVector(up, lean)
            .normalize()
        go(b2, nd, len * rr(0.66, 0.84), rad * 0.62, depth - 1, ord + 0.23)
      }
    }
    go(V(0, 0, 0), V(rr(-0.08, 0.08), 1, rr(-0.08, 0.08)).normalize(), 0.8, 0.085, depth0, 0)
    let my = 0,
      mr = 0
    for (let i = 0; i < Lf.p.length; i += 3) {
      my = Math.max(my, Lf.p[i + 1])
      mr = Math.max(mr, Math.hypot(Lf.p[i], Lf.p[i + 2]))
    }
    const mk = (o) => {
      const g = new THREE.BufferGeometry()
      for (let i = 0; i < o.p.length; i += 3) {
        o.p[i] /= mr
        o.p[i + 1] /= my
        o.p[i + 2] /= mr
        const j = (i / 3) * 4
        o.q[j] /= mr
        o.q[j + 1] /= my
        o.q[j + 2] /= mr
      }
      g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3))
      g.setAttribute('normal', new THREE.Float32BufferAttribute(o.n, 3))
      if (o.u) g.setAttribute('uv', new THREE.Float32BufferAttribute(o.u, 2))
      g.setAttribute('aQ', new THREE.Float32BufferAttribute(o.q, 4))
      return g
    }
    return [mk(W), mk(Lf)]
  }
  const blocks = (t) =>
    eye.some((c) => Math.hypot(c[0] - t[0], c[1] - t[1]) < t[2] + (c[3] ?? 6.5) && c[2] < t[3] + t[2] * 2 + 2)
  for (let i = T.length; i--;) if (blocks(T[i])) T.splice(i, 1)
  const isC = (t) => inside(t, camp),
    close = T.filter(isC),
    farT = T.filter((t) => !isC(t)),
    champa = close.filter((t) => t[2] < 2.3 && t[3] > 3),
    broad = close.filter((t) => !champa.includes(t))
  await rest()
  for (const [list, geos] of [
    [champa, [sprout(0.12, 0.62, 2, 0.3), sprout(0.1, 0.7, 2, 0.28)]],
    [broad, [sprout(0.1, 0.6, 5, 0.36), sprout(0.16, 0.52, 5, 0.38)]],
  ])
    geos.forEach((G, k) => {
      const l = list.filter((_, i) => i % 2 === k),
        put = (o, i) => {
          const [e, n, r, h] = l[i]
          o.position.set(e, 0, -n)
          o.scale.set(r, h + r, r)
          o.rotation.y = i * 2.4
        }
      inst(G[0], mat('solid', { def: { TREE: 1 } }), l.length, (o, i) => {
        put(o, i)
        return hex(0x8a5a48)
      })
      inst(G[1], mat('leaf', { map: lt, side: ds, def: { SWAY: 1, TREE: 1 } }), l.length, (o, i) => {
        put(o, i)
        return l[i][4]
      })
    })
  const cg2 = cg.clone()
  cg2.setAttribute('position', new THREE.BufferAttribute(cg.attributes.position.array.slice(0, 22 * 18), 3))
  cg2.setAttribute('normal', new THREE.BufferAttribute(cg.attributes.normal.array.slice(0, 22 * 18), 3))
  cg2.setAttribute('uv', new THREE.BufferAttribute(cg.attributes.uv.array.slice(0, 22 * 12), 2))
  await rest()
  inst(cg, mat('leaf', { map: lt, side: ds, def: { SWAY: 1 } }), farT.length, (o, i) => {
    const [e, n, r, h, c] = farT[i]
    o.position.set(e, h + r * 0.25, -n)
    o.scale.set(r, r * 0.95, r)
    o.rotation.y = i
    return c
  })
  const tg = new THREE.CylinderGeometry(0.6, 1, 1, 6, 1, true).translate(0, 0.5, 0)
  await rest()
  inst(tg, mat('solid', { def: { WIND: 1 } }), farT.length + Pm.length, (o, i) => {
    if (i < farT.length) {
      const [e, n, r, h] = farT[i]
      o.position.set(e, 0, -n)
      o.scale.set(r * 0.11, h, r * 0.11)
      return hex(0x7a4a3c)
    }
    const [e, n, h] = Pm[i - farT.length]
    o.position.set(e, 0, -n)
    o.scale.set(0.27, h, 0.27)
    return hex(0xd9c6b4)
  })

  // --- instanced foliage: grass tufts, shrubs, potted plants, fallen leaves ---
  await rest()
  const clear = (p, d) => PATHS.every((q) => near(p, q[1]) > d) && foot.every((f) => !inside(p, f)),
    scatter = async (P, k, d) => {
      const o = [],
        xs = P.map((p) => p[0]),
        ns = P.map((p) => p[1])
      for (let i = 0; i < k * 6 && o.length < k; i++) {
        await rest()
        const p = [rr(Math.min(...xs), Math.max(...xs)), rr(Math.min(...ns), Math.max(...ns))]
        if (inside(p, P) && clear(p, d)) o.push(p)
      }
      return o
    }
  const garden = [
      [-46, 79.5],
      [-41, 75.5],
      [-12, 76.5],
      [-3, 76],
      [-2, 86],
    ],
    grove = [
      [-74, 71],
      [-88, 42],
      [-72, 41],
      [-43, 42],
      [-43, 73],
      [-52, 80],
    ]
  const gp = [...(await scatter(SITE.lawn, 8200, 0.8)), ...(await scatter(garden, 1500, 1)), ...(await scatter(grove, 3300, 2.8))],
    bl = { p: [], n: [], u: [] }
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9 + rr(-0.3, 0.3),
      d = rr(0.02, 0.16),
      h = rr(0.55, 1),
      l = rr(0.05, 0.3),
      c = Math.cos(a),
      z = Math.sin(a),
      w = 0.032
    bl.p.push(c * d - z * w, 0, z * d + c * w, c * d + z * w, 0, z * d - c * w, c * (d + l), h, z * (d + l))
    for (let k = 0; k < 3; k++) bl.n.push(c * 0.5, 0.8, z * 0.5)
    bl.u.push(0, 0, 1, 0, 0.5, 1)
  }
  const gg = new THREE.BufferGeometry()
  gg.setAttribute('position', new THREE.Float32BufferAttribute(bl.p, 3))
  gg.setAttribute('normal', new THREE.Float32BufferAttribute(bl.n, 3))
  gg.setAttribute('uv', new THREE.Float32BufferAttribute(bl.u, 2))
  const gc2 = [0x9fae45, 0x8a9c3c, 0xb7b64c, 0x7d9040, 0xc7b850].map(hex)
  await rest()
  inst(gg, mat('grass', { side: ds, def: { GRASS: 1 } }), gp.length, (o, i) => {
    o.position.set(gp[i][0], 0, -gp[i][1])
    const q = rr(0.24, 0.46) * (i < 8200 ? 1 : 1.35)
    o.scale.set(q * 1.5, q, q * 1.5)
    o.rotation.y = i
    return pick(gc2)
  })
  const sh = [],
    pots = []
  for (let e = -40; e < -4; e += 1.5) sh.push([e, 76.3 + (e + 40) * 0.02, rr(0.55, 0.8)])
  for (let i = 0; i < 9; i++) sh.push([10 + i * 2.7, 65.4 + i * 0.36, rr(0.5, 0.8)])
  for (let e = 9; e < 44; e += 1.7) if (Math.abs(e - 23.6) > 3) sh.push([e, 35.9, rr(0.5, 0.75)])
  for (let n = -40; n < 20; n += 1.8)
    if (Math.abs(n - 12) > 5 && Math.abs(n + 12) > 5) sh.push([3.4, n, rr(0.5, 0.8)])
  for (const p of await scatter(grove, 40, 3.4)) sh.push([...p, rr(0.6, 1.1)])
  sh.splice(
    sh.findIndex((p) => p[0] === 12.7),
    1,
  )
  for (let i = 0; i < 12; i++) pots.push([-33 + i * 2.9, 75.6])
  for (const p of [
    [-14.3, 38.3],
    [-12.2, 38.7],
    [-6.2, 38],
    [-4.6, 37.7],
    [16.9, 46],
    [31.4, 46],
  ])
    pots.push(p)
  const sc2 = [0x6f8f3a, 0x8fa53c, 0xb9b04a, 0x5f8240, 0xd98a5a].map(hex),
    all = [...sh, ...pots.map((p) => [...p, 0.42, 0.5])]
  await rest()
  inst(cg2, mat('leaf', { map: lt, side: ds, def: { SWAY: 1 } }), all.length, (o, i) => {
    const [e, n, r, y = 0] = all[i]
    o.position.set(e, y + r * 0.55, -n)
    o.scale.set(r, r * 0.85, r)
    o.rotation.y = i * 1.7
    return pick(sc2)
  })
  await rest()
  inst(
    new THREE.CylinderGeometry(0.3, 0.2, 0.42, 8).translate(0, 0.21, 0),
    mat('solid'),
    pots.length,
    (o, i) => {
      o.position.set(pots[i][0], 0, -pots[i][1])
      return hex(0xc4502f)
    },
  )
  const fl = [
    ...(await scatter(grove, 420, 0.5)),
    ...(await scatter(
      [
        [-40, 68],
        [-40, 76],
        [2, 76],
        [2, 68],
      ],
      420,
      0.2,
    )),
  ]
  await rest()
  inst(
    new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    mat('leaf', { map: lt, side: ds, def: { DRIFT: 1 } }),
    fl.length,
    (o, i) => {
      o.position.set(fl[i][0], 0.05, -fl[i][1])
      o.scale.setScalar(rr(0.35, 0.8))
      o.rotation.y = i
      return pick([hex(0xe39a35), hex(0xf0a7b0), hex(0xc9662f)])
    },
  )
  await rest()
  inst(fg, mat('leaf', { map: ft, side: ds, def: { SWAY: 1 } }), Pm.length, (o, i) => {
    const [e, n, h] = Pm[i]
    o.position.set(e, h - 0.1, -n)
    o.scale.setScalar(h > 6 ? 3.5 : 3)
    o.rotation.y = i * 1.3
    return pick([hex(0x7d9438), hex(0x9aa03a), hex(0x688a3e)])
  })

  // --- eroded hills around campus, baked by erode.mjs: snapshots of the simulation + where the water ran ---
  await rest()
  const TI = JSON.parse(new TextDecoder().decode(await asset('terrain.json'))),
    TB = new Uint16Array(await asset('terrain.bin')),
    tn = TI.n,
    nn = tn * tn,
    hv = (i) => TI.lo + (TB[i] / 65535) * (TI.hi - TI.lo),
    t2 = new Uint16Array(nn * 4),
    hf = THREE.DataUtils.toHalfFloat
  for (let i = 0; i < nn; i++) {
    if (!(i & 2047)) await rest()
    t2[i * 4] = hf(hv(i))
    t2[i * 4 + 1] = hf(TB[nn + i] / 65535)
  }
  const ht = (d) => {
    const t = new THREE.DataTexture(d, tn, tn, THREE.RGBAFormat, THREE.HalfFloatType)
    t.minFilter = t.magFilter = THREE.LinearFilter
    t.needsUpdate = true
    return t
  }
  const tm = new THREE.ShaderMaterial({
    uniforms: {
      ...U,
      uMap: { value: null },
      uInk: { value: null },
      uT2: { value: ht(t2) },
      uS: { value: TI.S },
    },
    vertexShader:
      TER +
      `varying vec3 vW,vN,vC; varying vec2 vUv; varying float vF; void main(){ vec3 p=position; vUv=p.xz/uS+.5; float r=length(p.xz); p.y=th(vUv)-1.2*(1.-smoothstep(470.,505.,r)); vW=p; vN=vC=vec3(0.); vF=r; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: COMMON + TER + TERF,
  })
  add(new THREE.Mesh(new THREE.PlaneGeometry(TI.S * 0.998, TI.S * 0.998, 110, 110).rotateX(-Math.PI / 2), tm))
  const ti = (e, n) => {
      const c = (v) => Math.max(0, Math.min(tn - 1, Math.round(v * (tn - 1))))
      return c(-n / TI.S + 0.5) * tn + c(e / TI.S + 0.5)
    },
    hAt = (e, n) => hv(ti(e, n)),
    wet = (e, n) => TB[nn + ti(e, n)] / 65535
  const far = [],
    bush = []
  for (let i = 0; i < 60000 && far.length < 1500; i++) {
    if (!(i & 255)) await rest()
    const a = rr(0, 6.283),
      d = Math.sqrt(rr(0.045, 1)) * 2100,
      e = Math.cos(a) * d,
      n = Math.sin(a) * d,
      h = hAt(e, n)
    if (d < 450 || h / TI.EX > 16 || Math.abs(hAt(e + 25, n) - h) + Math.abs(hAt(e, n + 25) - h) > 9) continue
    far.push([e, n, h])
  }
  for (let i = 0; i < 90000 && bush.length < 1700; i++) {
    if (!(i & 255)) await rest()
    const e = rr(-2700, 2700),
      n = rr(-2700, 2700),
      h = hAt(e, n)
    if (Math.hypot(e, n) < 560 || h / TI.EX < 18 || wet(e, n) < rr(0.35, 1.1)) continue
    bush.push([e, n, h])
  } // trees gather where the water ran
  await rest()
  inst(
    new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
    mat('block', { def: { HILL: 1 } }),
    far.length,
    (o, i) => {
      const [e, n, h] = far[i]
      o.position.set(e, h - 1.5, -n)
      o.scale.set(rr(12, 24), R() < 0.1 ? rr(24, 42) : rr(6, 16), rr(11, 22))
      o.rotation.y = rr(-0.2, 0.2)
      return pick(cc)
    },
  )
  await rest()
  inst(new THREE.IcosahedronGeometry(1, 0), mat('solid', { def: { HILL: 1 } }), bush.length, (o, i) => {
    const [e, n, h] = bush[i],
      q = rr(6, 13)
    o.position.set(e, h + q * 0.3, -n)
    o.scale.set(q, q * 0.75, q)
    o.rotation.y = i
    return pick([hex(0x6f7f34), hex(0x8a8a38), hex(0x59703a)])
  })

  // --- parked two-wheelers, cars, students ---
  await rest()
  const B = []
  for (let e = -36; e < -18; e += 1.05) if (R() < 0.9) B.push([e, 34.6, Math.PI / 2 + rr(-0.2, 0.2)])
  for (let n = 47; n < 64; n += 1.1) B.push([12.2, n, rr(-0.2, 0.2)])
  for (let n = -30; n < 6; n += 1.2) if (R() < 0.7) B.push([-48, n, rr(-0.2, 0.2)])
  for (let n = 44; n < 60; n += 1.1) if (R() < 0.8) B.push([43.6, n, Math.PI + rr(-0.2, 0.2)])
  const parked = B.splice(0).filter((b) =>
      [
        [13, 57],
        [14.6, 51],
      ].every((g) => Math.hypot(b[0] - g[0], b[1] - g[1]) > 2.5),
    ),
    HEAD = VERT.slice(0, VERT.indexOf('#ifdef TREE')),
    act = (vs, fs, o = {}) =>
      new THREE.ShaderMaterial({
        uniforms: U,
        vertexShader: vs,
        fragmentShader: COMMON + fs,
        side: ds,
        ...o,
      }),
    VV = ACT.VEH_VERT(HEAD),
    vm = act(VV, ACT.VEH_FRAG)
  const park = async (mk, list, lean, cols) => {
    const put = (o, i) => {
      const v = list[i]
      o.rotation.order = 'YXZ'
      o.position.set(v[0], 0, -v[1])
      o.rotation.y = v[2]
      o.rotation.x = lean
      return null
    }
    const C = {},
      col = list.map((v) => v[3] ?? pick(cols))
    list.forEach((v, i) => (C[Math.round(v[0] / 30) + '|' + Math.round(v[1] / 30)] ??= []).push(i))
    await rest()
    const g = mk()
    await rest()
    const f = ACT.far(mk)
    for (const L of Object.values(C)) {
      await rest()
      const [n, h] = [g, f].map((q) => {
        const o = inst(q, vm, L.length, (o, i) => (put(o, L[i]), col[L[i]]))
        o.computeBoundingSphere()
        return o
      })
      lod.push([n, h, n.boundingSphere, 24])
    }
  }
  const paint = [0xc92a3c, 0x23202e, 0xe9e4ea, 0x2a6fb0, 0x8d8a96, 0x1f3f63, 0xd9772a, 0x5b1f2c].map(hex),
    CARS = [
      [-44, -8, 0, COL.car1, 0],
      [-44, -14, 0, COL.car2, 2],
      [-44, 1, 0.05, COL.car3, 0],
      [-72, -2, 1.57, COL.car1, 1],
      [-100, 8, 1.5, COL.car4, 0],
      [41, 39.4, 0.02, COL.car1, 1],
    ]
  await park(
    () => ACT.scooter(),
    parked.filter((_, i) => (i * 7) % 5 < 3),
    -0.1,
    paint,
  )
  await park(
    () => ACT.moto(),
    parked.filter((_, i) => (i * 7) % 5 >= 3),
    -0.13,
    paint,
  )
  for (const k of [0, 1, 2])
    await park(
      () => ACT.car(k),
      CARS.filter((c) => c[4] === k),
      0,
      paint,
    )
  const pp = [],
    walk = (a, c, k) => {
      const l = Math.hypot(c[0] - a[0], c[1] - a[1])
      for (let i = 0; i < k; i++) {
        const o = rr(-1.3, 1.3),
          n = [-(c[1] - a[1]) / l, (c[0] - a[0]) / l]
        pp.push([
          a[0] + n[0] * o,
          0,
          -(a[1] + n[1] * o),
          rr(0, l),
          (c[0] - a[0]) / l,
          -(c[1] - a[1]) / l,
          l,
          Math.floor(R() * 8),
        ])
      }
    },
    stand = (e, n, k, s = 1.6) => {
      for (let i = 0; i < k; i++) {
        const a = (i / k) * 6.28
        pp.push([
          e + Math.cos(a) * s * rr(0.7, 1),
          0,
          -(n + Math.sin(a) * s * rr(0.7, 1)),
          0,
          0,
          0,
          0,
          Math.atan2(Math.sin(a), -Math.cos(a)) + rr(-0.3, 0.3),
        ])
      }
    }
  walk([-60, 38.5], [2, 39], 9)
  walk([2, 39], [-60, 41], 7)
  walk([-36, 73.5], [0, 74], 7)
  walk([0, 73], [-36, 72.4], 6)
  walk([-21, 34], [-21, 20], 3)
  walk([-1.8, 10], [-2.4, -36], 6)
  walk([-77, 9], [-76, 34], 4)
  walk([8, 44], [6, 66], 4)
  stand(12.4, 45, 4, 1.1)
  stand(-9, 3, 4)
  stand(3, 66.5, 4)
  for (let i = 0; i < 26; i++) {
    const t = R(),
      f = 1 + Math.floor(R() * 4),
      p = [-46 + 43 * t, 81 + 6.2 * t]
    pp.push([p[0] + 0.1, f * F, -(p[1] - 1.3), 0, 0, 0, 0, Math.PI / 2 + rr(-0.5, 0.5)])
  }
  await rest()
  const pg = ACT.person(),
    col = {
      s: [
        0xf2b134, 0xc9385f, 0x4a56b8, 0x2f94b8, 0xe9e4da, 0x6fa862, 0x8d3f9c, 0x2b2a3a, 0xd96a34, 0xa9c4dd,
      ].map(hex),
      t: [0x2f3a5c, 0x22202e, 0x55618a, 0x6b5a4a, 0x3b3550, 0x8a7f72].map(hex),
      k: [0xc08a62, 0xa06c48, 0x8a5a3c, 0xb47c56, 0xd0a07a].map(hex),
    },
    I = { iA: [], iB: [], iC: [], iS: [], iT: [], iK: [] }
  pp.forEach((p) => {
    const f = R() < 0.45,
      still = !p[6],
      up = p[1] > 0,
      st =
        (f ? 1 : 0) + (R() < (still ? 0.35 : 0.6) ? 2 : 0) + (f && R() < 0.55 ? 4 : 0) + (R() < 0.35 ? 8 : 0)
    I.iA.push(...p.slice(0, 4))
    I.iB.push(p[4], p[5], p[6], still ? (p[7] ?? 0) : Math.atan2(p[5], p[4]))
    I.iC.push(
      R(),
      st,
      f ? rr(0.9, 0.97) : rr(0.96, 1.05),
      still && !up ? Math.floor(rr(0, 3.6)) : up ? pick([0, 0, 1]) : pick([0, 0, 0, 0, 1]),
    )
    I.iS.push(...pick(col.s))
    I.iT.push(...pick(col.t))
    I.iK.push(...pick(col.k))
  })
  // the club on the lawn, sitting and looking up; two more order at the canteen
  const HOOD = [0x23265e, 0xe06a28, 0x6a49d8, 0x23265e, 0xb79af2, 0x1f1b2e].map(hex),
    sit = (L, x, y, z, hd, pose, o = {}) => {
      L.iA.push(x, y, z, 0)
      L.iB.push(0, 0, 0, hd)
      L.iC.push(o.sd ?? R(), (R() < 0.42 ? 1 : 0) + 8 + 16, rr(0.95, 1.03), pose)
      L.iS.push(...(o.c ?? pick(HOOD)))
      L.iT.push(...pick(col.t))
      L.iK.push(...pick(col.k))
    }
  {
    const S = []
    for (let t = 0; t < 4000 && S.length < 30; t++) {
      const d = rr(4.2, 15),
        a = -0.63 + rr(-0.72, 0.62),
        p = [-34 + Math.cos(a) * d, 64 + Math.sin(a) * d]
      if (
        !inside(p, SITE.lawn) ||
        Math.hypot(p[0] + 34, p[1] - 49) < 2.6 ||
        S.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1.25)
      )
        continue
      S.push(p)
      sit(I, p[0], 0, -p[1], 0.63 + rr(-0.22, 0.22), 4)
    }
  }
  sit(I, 21.2, 0, -47.9, -Math.PI / 2, 0, { c: HOOD[1] })
  sit(I, 22.5, 0, -47.8, -Math.PI / 2 + 0.3, 1, { c: HOOD[0] })
  sit(I, 27.6, 0, -47.9, -Math.PI / 2 - 0.2, 6, { c: HOOD[2] })
  sit(I, 24.6, 0, -50.9, Math.PI / 2, 0, { c: HOOD[3] })
  sit(I, 28.6, 0, -51, Math.PI / 2 + 0.3, 2, { c: HOOD[4] })
  const count = I.iA.length / 4
  for (const k in I)
    pg.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(I[k]), I[k].length / count))
  pg.instanceCount = count
  const PV = '#define ASIDE\n' + ACT.PPL_VERT(HEAD),
    at = (i, end) => [
      I.iA[i * 4] + (end ? I.iB[i * 4] * I.iB[i * 4 + 2] : 0),
      I.iA[i * 4 + 1] + 1,
      I.iA[i * 4 + 2] + (end ? I.iB[i * 4 + 1] * I.iB[i * 4 + 2] : 0),
    ]
  {
    const m = act(PV, ACT.PPL_FRAG),
      md = act(PV, ACT.CAST_FRAG, {
        defines: { CAST: 1, DISC: 1 },
        transparent: true,
        depthWrite: false,
        blending: THREE.CustomBlending,
        blendSrc: THREE.ZeroFactor,
        blendDst: THREE.SrcColorFactor,
      }),
      dg = ACT.person(true)
    for (const [k, a] of Object.entries(pg.attributes))
      if (a.isInstancedBufferAttribute) dg.setAttribute(k, a)
    const pf = ACT.far(() => ACT.person())
    ACT.crowds(pg, 18, at, 1.4).forEach((g) => {
      const n = add(new THREE.Mesh(g, m)),
        h = new THREE.InstancedBufferGeometry()
      for (const [k, a] of Object.entries(g.attributes))
        h.setAttribute(k, a.isInstancedBufferAttribute ? a : pf.attributes[k])
      h.index = pf.index
      h.instanceCount = g.instanceCount
      h.boundingSphere = g.boundingSphere
      const f = add(new THREE.Mesh(h, m))
      n.frustumCulled = f.frustumCulled = true
      lod.push([n, f, g.boundingSphere, 26])
    })
    ACT.crowds(dg, 60, at, 1.4).forEach((g) => {
      const o = add(new THREE.Mesh(g, md))
      o.renderOrder = 1
      o.frustumCulled = true
    })
  }

  // soft shade under the feet

  {
    // bake ambient occlusion: blurred footprints at two sizes, plus the plants and parked bikes
    const N = 1024,
      k = N / 400,
      lay = (px, extra) => {
        const [, x] = cv(N, N)
        x.filter = `blur(${px * k}px)`
        x.fillStyle = '#fff'
        const [c0, y] = cv(N, N)
        y.fillStyle = '#fff'
        for (const P of b.foot) {
          y.beginPath()
          P.forEach((p, i) => y[i ? 'lineTo' : 'moveTo']((p[0] + 200) * k, (200 - p[1]) * k))
          y.fill()
        }
        if (extra) {
          for (const [e, n, q] of all) {
            y.beginPath()
            y.arc((e + 200) * k, (200 - n) * k, q * k, 0, 6.3)
            y.fill()
          }
          for (const t of T) {
            y.beginPath()
            y.arc((t[0] + 200) * k, (200 - t[1]) * k, 0.55 * k, 0, 6.3)
            y.fill()
          }
        } else {
          y.globalAlpha = 0.55
          for (const t of T) {
            y.beginPath()
            y.arc((t[0] + 200) * k, (200 - t[1]) * k, t[2] * 0.9 * k, 0, 6.3)
            y.fill()
          }
        }
        x.drawImage(c0, 0, 0)
        return x.getImageData(0, 0, N, N).data
      }
    await rest()
    const A = lay(0.9, 1)
    await rest()
    const [vc, y] = cv(N, N),
      [, vx] = cv(N, N)
    y.fillStyle = '#fff'
    for (const [L, w, h] of [
      [parked, 1.7, 0.85],
      [CARS, 4.0, 1.8],
    ])
      for (const q of L) {
        y.save()
        y.translate((q[0] + 200) * k, (200 - q[1]) * k)
        y.rotate(-q[2])
        y.fillRect((-w / 2) * k, (-h / 2) * k, w * k, h * k)
        y.restore()
      }
    vx.filter = `blur(${0.34 * k}px)`
    vx.drawImage(vc, 0, 0)
    const cars = vx.getImageData(0, 0, N, N).data
    await rest()
    const B = lay(4.5),
      d = new Uint8Array(N * N * 2)
    await rest()
    for (let i = 0; i < N * N; i++) {
      d[i * 2] = Math.max(A[i * 4 + 3], cars[i * 4 + 3])
      d[i * 2 + 1] = B[i * 4 + 3]
    }
    const t = new THREE.DataTexture(d, N, N, THREE.RGFormat)
    t.minFilter = t.magFilter = THREE.LinearFilter
    t.needsUpdate = true
    U.uAO.value = t
  }
  // bulbs: canteen string lights and lamp heads; fruit in the crates
  const bulbs = [],
    hang = (a, c, k, dip) => {
      for (let i = 0; i <= k; i++) {
        const t = i / k
        bulbs.push([
          a[0] + (c[0] - a[0]) * t,
          a[1] + (c[1] - a[1]) * t - dip * 4 * t * (1 - t),
          a[2] + (c[2] - a[2]) * t,
        ])
      }
    }
  hang([17, 4.3, 43.6], [17.2, 3.5, 48.8], 7, 0.5)
  hang([31, 4.3, 43.6], [30.8, 3.5, 48.8], 7, 0.5)
  hang([17, 4.3, 43.6], [31, 4.3, 43.6], 17, 0.25)
  hang([16.7, 2.42, 47.2], [31.3, 2.42, 47.2], 26, 0.0)
  const bm = new THREE.ShaderMaterial({
      uniforms: U,
      vertexShader: `varying float h; void main(){ vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); h=fract(dot(instanceMatrix[3].xyz,vec3(3.1,5.7,1.3))); gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `uniform float uNight,uTime; varying float h; void main(){ gl_FragColor=vec4(mix(vec3(.93,.86,.72),vec3(1.,.90,.52)*(.94+.06*sin(uTime*3.+h*40.)),smoothstep(h*.5,h*.5+.4,uNight)),1.); }`,
    }),
    all2 = [
      ...bulbs.map((q) => [...q, 0.06]),
      ...[
        [-34, 71],
        [-20, 71.5],
        [-6, 71],
        [-1, 42.6],
        [-47, 36],
        [30, 45],
      ].flatMap(([e, n]) => [-1, 1].map((q) => [e + q * 1.9, 7.9, n, 0.2])),
    ]
  await rest()
  inst(new THREE.SphereGeometry(1, 8, 6), bm, all2.length, (o, i) => {
    const q = all2[i]
    o.position.set(q[0], q[1], -q[2])
    o.scale.setScalar(q[3])
    return [1, 1, 1]
  })
  const fr = CR.flatMap(([e, n, y], c) =>
    Array.from({ length: 26 }, (_, i) => [
      e - 0.48 + (i % 7) * 0.16 + rr(-0.02, 0.02),
      n - 0.26 + ((i / 7) | 0) * 0.17,
      y + (i % 7 > 0 && i % 7 < 6 ? 0.06 : 0) + rr(0, 0.03),
      c,
    ]),
  )
  await rest()
  inst(new THREE.IcosahedronGeometry(0.095, 1), mat('solid', { def: { METAL: 1 } }), fr.length, (o, i) => {
    const q = fr[i]
    o.position.set(q[0], q[2], -q[1])
    return [
      [1, 0.62, 0.12],
      [0.93, 0.22, 0.18],
      [1, 0.8, 0.22],
      [0.55, 0.8, 0.25],
      [0.68, 0.28, 0.62],
    ][q[3] % 5]
  })
  return {
    kit: {
      Builder,
      SURF,
      COL,
      mat,
      act,
      add,
      inst,
      lines,
      tex,
      panel,
      sit,
      VV,
      PV,
      HOOD,
      on: (t, f) => {
        const o = into
        into = t
        const made = f()
        into = o
        return made
      },
    },
    scene,
    U,
    hAt,
    near: (p) => {
      for (const [n, f, b, d] of lod) f.visible = !(n.visible = p.distanceTo(b.center) - b.radius < d)
    },
  }
}
const firstSeed = seed
