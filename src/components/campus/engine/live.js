// Draws the campus, the rooms behind its doors and the stars. Night only, to stay light.
import * as THREE from 'three'
import { createWorld, makeRest } from './world.js'
import { LOGO } from './signs.js'
import { makeRocket } from './rocket.js'
import { makeLaunch } from './launch.js'
import { makeRoom } from './rooms.js'
import { DOOR, makeTrack } from './route.js'
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  ss = (a, b, x) => {
    x = cl((x - a) / (b - a))
    return x * x * (3 - 2 * x)
  },
  V = (x, y, z) => new THREE.Vector3(x, y, z)
const inR = (r, ...p) => V(...p).applyMatrix4(DOOR[r].M)

// Indoors or outdoors? The rooms are larger than the real ones, so being "within" a room says nothing: you are inside only after going through its door
const la = V(0, 0, 0),
  lb = V(0, 0, 0),
  inGap = (d, p) => Math.abs(p.z) < d.w / 2 + 0.35 && p.y > -0.5 && p.y < d.h + 0.5
const passDoor = (room, a, b) => {
  for (const [r, d] of Object.entries(DOOR)) {
    la.copy(a).applyMatrix4(d.I)
    lb.copy(b).applyMatrix4(d.I)
    if (room === r && la.x >= 0 && lb.x < 0) return ''
    if (!room && la.x < 0 && lb.x >= 0 && inGap(d, lb)) return r
  }
  return room
}

// ---------- ways between two spots: along the paths, a little above people's heads, through the doors ----------
const VIA = {
  'hallout hall1': [
    ['hall', -5.2, 1.6, -1],
    ['hall', -1.7, 1.68, 0],
  ],
  'arcade balcony': [
    ['class', -8.2, 1.2, 0.6],
    ['class', -4, 2.2, 0],
  ],
  'oldout old1': [['old', -3, 1.8, 0]],
}
export function ways(N) {
  const out = Object.values(N).filter((s) => !s.room && s.id !== 'sky' && s.id !== 'balcony'),
    dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z),
    P = (s) => V(s.x, s.y, s.z)
  const path = (a, b) => {
    const D = { [a]: 0 },
      from = {},
      open = new Set([a])
    while (open.size) {
      const u = [...open].sort((p, q) => D[p] - D[q])[0]
      open.delete(u)
      if (u === b) break
      for (const l of N[u].links) {
        const d = D[u] + dist(N[u], N[l])
        if (!(D[l] <= d)) {
          D[l] = d
          from[l] = u
          open.add(l)
        }
      }
    }
    const L = [b]
    while (L[0] !== a) {
      if (!from[L[0]]) return null
      L.unshift(from[L[0]])
    }
    return { L, d: D[b] }
  }
  const legs = (L) => {
    const total = L.slice(1).reduce((s, id, i) => s + dist(N[L[i]], N[id]), 0),
      up = Math.min(4.6, 0.7 + total * 0.055),
      pts = [P(N[L[0]])]
    for (let i = 1; i < L.length; i++) {
      const a = N[L[i - 1]],
        b = N[L[i]],
        f = VIA[a.id + ' ' + b.id],
        g = VIA[b.id + ' ' + a.id],
        outside = out.includes(a) && out.includes(b),
        n = f ?? (g && [...g].reverse())
      if (n) for (const [r, ...p] of n) pts.push(inR(r, ...p))
      else if (outside && (L.length === 2 || i === 1 || i === L.length - 1) && dist(a, b) > 7)
        pts.push(
          P(a)
            .lerp(P(b), 0.5)
            .add(V(0, up * (L.length === 2 ? 1 : 0.75), 0)),
        )
      pts.push(P(b).add(V(0, out.includes(b) && i < L.length - 1 && out.includes(N[L[i + 1]]) ? up : 0, 0)))
    }
    return pts
  }
  return (a, b, P0, P1, room0 = N[a].room) => {
    let pts
    const near = (id) => {
      if (out.includes(N[id])) return id
      return out.map((s) => [path(id, s.id)?.d ?? 1e9, s.id]).sort((p, q) => p[0] - q[0])[0][1]
    }
    if (b === 'sky' || a === 'sky') {
      const g = b === 'sky' ? a : b,
        o = near(g),
        S = P(N.sky),
        G = P(N[o]),
        rise = [G.clone().add(V(0, 12, 0)), G.clone().lerp(S, 0.3).setY(34)],
        down = legs(path(o, g).L).slice(1)
      pts = [S, rise[1], rise[0], G.clone().add(V(0, g === o ? 0 : 0.8, 0)), ...down]
      if (g === o) pts.length = 4
      if (b === 'sky') pts.reverse()
    } else pts = a === b ? [P(N[a]), P(N[b])] : legs(path(a, b).L)
    if (P0) pts[0] = V(P0.x, P0.y, P0.z)
    if (P1) pts[pts.length - 1] = V(P1.x, P1.y, P1.z)
    if (pts[0].distanceTo(pts.at(-1)) < 0.05 && pts.length === 2) pts[1].y += 0.05
    const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal')
    c.arcLengthDivisions = 400
    const len = c.getLength(),
      q = V(0, 0, 0),
      at = (s) => c.getPointAt(cl(s), q),
      RN = 500,
      rooms = [room0],
      high = a === 'sky' || b === 'sky',
      M = 80,
      ys = [],
      ps = [],
      wr = (x) => Math.atan2(Math.sin(x), Math.cos(x)),
      dl = Math.min(0.2, Math.max(0.02, 4 / len))
    // where the eye points: start view -> along the way -> end view. Angles are unrolled first so the turn never flips
    for (let i = 0; i <= M; i++) {
      const s = i / M,
        u = at(Math.max(0, s - dl * 0.4)).clone(),
        d = at(Math.min(1, s + dl))
          .clone()
          .sub(u),
        h = Math.hypot(d.x, d.z),
        y = Math.atan2(d.x, -d.z)
      ys.push(i ? ys[i - 1] + (h > 0.25 * Math.abs(d.y) ? wr(y - ys[i - 1]) : 0) : y)
      ps.push(cl(Math.atan2(d.y, h) * 0.5, -0.35, 0.3))
    }
    {
      let u = at(0).clone()
      for (let i = 1; i <= RN; i++) {
        const v = at(i / RN).clone()
        rooms.push(passDoor(rooms[i - 1], u, v))
        u = v
      }
    }
    const get = (A, s) => {
      const i = Math.min(M - 1, (cl(s) * M) | 0)
      return A[i] + (A[i + 1] - A[i]) * (cl(s) * M - i)
    }
    // k = share of the time gone: a big turn is made first, then you set off
    return {
      len,
      at,
      high,
      rooms,
      end: wr(ys[M]),
      turn: (y0) => (high ? 0 : Math.abs(wr(ys[0] - y0))),
      pose: (k, y0, p0, y1, p1) => {
        const hold = high ? 0 : Math.min(0.26, Math.max(0, Math.abs(wr(ys[0] - y0)) - 0.5) * 0.11),
          s = ss(hold * 0.8, 1, k),
          u = at(s),
          o = { x: u.x, y: u.y, z: u.z, room: rooms[Math.round(s * RN)] }
        if (high) {
          const e = ss(0, 1, k)
          o.yaw = y0 + wr(y1 - y0) * e
          o.pitch = p0 + (p1 - p0) * e
          return o
        }
        const a = ss(0, Math.max(0.26, hold * 1.25), k),
          b = ss(0.66, 1, k),
          Y0 = ys[0] + wr(y0 - ys[0]),
          Y1 = ys[M] + wr(y1 - ys[M]),
          mx = (A, B, C) => (A + (B - A) * a) * (1 - b) + C * b
        o.yaw = mx(Y0, get(ys, s), Y1)
        o.pitch = mx(p0, get(ps, s), p1)
        return o
      },
    }
  }
}

export async function makeLive(
  canvas,
  { spots: N, photos: outs, events, portrait: small, signal, onProgress },
) {
  const rest = makeRest(signal),
    say = (f) => {
      signal.throwIfAborted()
      onProgress(f)
    },
    doors = Object.fromEntries(Object.entries(DOOR).map(([r, d]) => [r, { ...d, open: 0 }]))
  const gl = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    stencil: true,
    powerPreference: 'high-performance',
  })
  gl.outputColorSpace = THREE.LinearSRGBColorSpace
  gl.autoClear = false
  gl.debug.checkShaderErrors = import.meta.env.DEV // asking for errors makes the browser wait
  gl.info.autoReset = false
  const tracks = [makeTrack(false), makeTrack(true)],
    tk = tracks[+small],
    way = ways(N),
    S = Object.values(N),
    eye = Array.from({ length: 280 }, (_, j) => {
      const t = 6 + j * 0.23
      return [tk[0](t), -tk[2](t), tk[1](t)]
    }).concat(S.filter((s) => s.y < 10).map((s) => [s.x, -s.z, s.y, 3]))
  for (const a of S)
    for (const b of a.links)
      if (a.id < b) {
        const w = way(a.id, b)
        for (let i = 0; i <= 12; i++) {
          const p = w.at(i / 12)
          eye.push([p.x, -p.z, p.y, 0.9])
        }
      }
  const world = await createWorld(gl, 1280, 720, eye, events, rest),
    U = world.U,
    kit = world.kit,
    camera = new THREE.PerspectiveCamera(60, 1, 0.3, 9000),
    rcam = camera.clone()
  rcam.matrixAutoUpdate = false
  U.uGrow.value = U.uSky.value = U.uNight.value = 1
  U.uProg.value = 3000
  say(0.6)
  const rooms = {}
  for (const r of ['class', 'hall', 'old']) {
    await rest()
    rooms[r] = await makeRoom(r, kit, U, events, rest)
    rooms[r].back.visible = true
  }
  await rest()
  const rocket = await makeRocket(U, gl, small, rest),
    launch = makeLaunch(U, rocket)
  world.scene.add(rocket, ...launch.effects)
  say(0.75)
  // each door: an opening that lets the other side be drawn through it, and two leaves that swing, on both sides of the wall
  const hole = () =>
    new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      stencilFunc: THREE.AlwaysStencilFunc,
      stencilRef: 1,
      stencilZPass: THREE.ReplaceStencilOp,
      vertexShader: 'void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'void main(){ gl_FragColor=vec4(1.,.78,.42,1.); }',
    })
  const leaves = (g, x, w, h, dir, o) =>
    [-1, 1].map((s) => {
      const L = new THREE.Group()
      L.position.set(x, 0, (s * w) / 2)
      g.add(L)
      kit.on(L, () => {
        kit.inst(
          new THREE.BoxGeometry(0.06, h, w / 2 - 0.01).translate(0, h / 2, (-s * w) / 4),
          kit.mat('solid', o),
          1,
          () => [0.56, 0.29, 0.17],
        )
        kit.inst(
          new THREE.BoxGeometry(0.06, 0.5, 0.05).translate(0.07 * dir, 1.15, -s * (w / 2 - 0.14)),
          kit.mat('solid', { ...o, def: { ...o.def, METAL: 1 } }),
          1,
          () => [0.8, 0.78, 0.82],
        )
      })
      return [L, s]
    })
  for (const [r, d] of Object.entries(doors)) {
    const g = (d.g = new THREE.Group()),
      [w, h] = rooms[r].door
    g.matrixAutoUpdate = false
    g.matrix.copy(d.M)
    world.scene.add(g)
    d.q = new THREE.Mesh(
      new THREE.PlaneGeometry(d.w, d.h).rotateY(-Math.PI / 2).translate(0, d.h / 2, 0),
      hole(),
    )
    d.p = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h).rotateY(Math.PI / 2).translate(0.005, h / 2, 0),
      hole(),
    )
    d.q.renderOrder = d.p.renderOrder = 9
    g.add(d.q)
    rooms[r].scene.add(d.p)
    d.out = leaves(g, -0.05, d.w, d.h, -1, {})
    d.in = leaves(rooms[r].scene, 0.05, w, h, 1, rooms[r].o)
  }

  // ---------- stars that become the logo, then the outing photos ----------
  const c0 = V(tk[0](15), tk[1](15), tk[2](15)),
    sky = (() => {
      const yaw = tk[3](15) - (small ? 0.06 : 0.16),
        el = small ? 0.74 : 0.715,
        f = V(Math.sin(yaw) * Math.cos(el), Math.sin(el), -Math.cos(yaw) * Math.cos(el)),
        C = c0.clone().addScaledVector(f, 75),
        r = V(Math.cos(yaw), 0, Math.sin(yaw)),
        up = r.clone().cross(f).normalize()
      return (x, y) => C.clone().addScaledVector(r, x).addScaledVector(up, y)
    })()
  const FR = small
    ? [
        [2, 20.6, 26.5],
        [2, 4.2, 26.5],
        [2, -13.4, 26.5],
      ]
    : [
        [-23.5, -1.2, 21.5],
        [0, 0.8, 21.5],
        [23.5, -1.2, 21.5],
      ]
  await rest()
  const stars = await (async () => {
      const n = small ? 18000 : 30000,
        g = new THREE.BufferGeometry(),
        home = [],
        lg = [],
        ph = [],
        lc = [],
        pc = [],
        sd = [],
        Z = 700,
        c = document.createElement('canvas')
      c.width = c.height = Z
      const x = c.getContext('2d', { willReadFrequently: true })
      x.strokeStyle = '#8fd4ff'
      x.lineWidth = 9
      x.beginPath()
      x.roundRect(200, 40, 300, 300, 36)
      x.stroke()
      x.save()
      x.translate(242, 82)
      x.scale(24, 24)
      x.fillStyle = '#42b4ff'
      x.fill(new Path2D(LOGO), 'evenodd')
      x.restore()
      x.textAlign = 'center'
      x.fillStyle = '#ffffff'
      x.font = '700 128px "Space Grotesk"'
      x.fillText('AWS SBG', 350, 480)
      x.fillStyle = '#ffc04d'
      x.font = '700 84px "Space Grotesk"'
      x.fillText('× VIT PUNE', 350, 585)
      const D = x.getImageData(0, 0, Z, Z).data,
        on = []
      for (let j = 0; j < Z * Z; j++) if (D[j * 4 + 3] > 120) on.push(j)
      const im = outs.map((m) => {
          const q = document.createElement('canvas')
          q.width = 160
          q.height = Math.round((160 * m.height) / m.width)
          const y = q.getContext('2d', { willReadFrequently: true })
          y.drawImage(m, 0, 0, q.width, q.height)
          return { w: q.width, h: q.height, d: y.getImageData(0, 0, q.width, q.height).data }
        }),
        ls = (small ? 46 : 36) / Z,
        ox = small ? 0 : -15,
        oy = small ? 0 : -3
      let s = 11
      const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647
      for (let i = 0; i < n; i++) {
        if (!(i & 255)) await rest()
        const q = on[Math.floor(rnd() * on.length)],
          px = q % Z,
          py = (q / Z) | 0
        lg.push(...sky((px - Z / 2 + rnd()) * ls + ox, (Z * 0.46 - py + rnd()) * ls + oy).toArray())
        lc.push(D[q * 4] / 255, D[q * 4 + 1] / 255, D[q * 4 + 2] / 255)
        const a = i % 3,
          I = im[a],
          [fx, fy, fw] = FR[a],
          fh = (fw * I.h) / I.w
        if (i % 9 < 3) {
          const e = rnd() * 2 * (fw + fh),
            j = () => (rnd() + rnd() - 1) * 0.55
          const [X, Y] =
            e < fw
              ? [e - fw / 2, fh / 2]
              : e < 2 * fw
                ? [e - fw * 1.5, -fh / 2]
                : e < 2 * fw + fh
                  ? [-fw / 2, e - 2 * fw - fh / 2]
                  : [fw / 2, e - 2 * fw - fh * 1.5]
          ph.push(...sky(fx + X + j(), fy + Y + j()).toArray())
          pc.push(1, 0.96, 0.86)
        } else {
          const X = rnd(),
            Y = rnd(),
            p = (((Y * I.h) | 0) * I.w + ((X * I.w) | 0)) * 4
          ph.push(...sky(fx + (X - 0.5) * fw, fy + (0.5 - Y) * fh).toArray())
          pc.push(I.d[p] / 255 + 0.05, I.d[p + 1] / 255 + 0.05, I.d[p + 2] / 255 + 0.08)
        }
        home.push(...sky((rnd() - 0.5) * 190, (rnd() - 0.42) * 120).toArray())
        sd.push(rnd())
      }
      const at = (k, a, z) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, z))
      at('position', home, 3)
      at('aL', lg, 3)
      at('aP', ph, 3)
      at('cL', lc, 3)
      at('cP', pc, 3)
      at('aS', sd, 1)
      const m = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          t: U.uTime,
          L: { value: 0 },
          P: { value: 0 },
          F: { value: 0 },
          A: { value: 0 },
          px: { value: 1 },
        },
        vertexShader: `attribute vec3 aL,aP,cL,cP; attribute float aS; uniform float t,L,P,A,F,px; varying vec4 c; float e(float x){ x=clamp(x,0.,1.); return x*x*(3.-2.*x); }
 void main(){ float l=e(L*1.55-aS*.55), p=e(P*1.55-fract(aS*7.3)*.55); vec3 w=mix(mix(position,aL,l),aP,p); float mv=l*(1.-l)*4.*step(P,.001)+p*(1.-p)*4.; w+=vec3(sin(aS*90.+t*1.3),cos(aS*70.+t),sin(aS*50.-t))*(mv*5.+.03); vec3 col=mix(mix(vec3(.85,.88,1.),cL,l),cP,p); float tw=.72+.28*sin(t*(2.+aS*5.)+aS*200.), keep=mix(step(aS,.10),1.,max(l,p)); c=vec4(col,A*keep*mix(tw*.8,mix(.85,.62,p),max(l,p))+A*mv*.25); c.a*=1.-F*(1.-step(.995,cP.r)*step(cP.b,.861)*step(.859,cP.b)); vec4 q=viewMatrix*vec4(w,1.); gl_Position=c.a<.004?vec4(2.,2.,2.,1.):projectionMatrix*q; gl_PointSize=px*mix(mix(2.6+2.4*fract(aS*31.),3.1,l),3.6,p); }`,
        fragmentShader: `varying vec4 c; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(c.rgb*c.a*smoothstep(.5,.15,d),1.); }`,
      })
      const p = new THREE.Points(g, m)
      p.frustumCulled = false
      world.scene.add(p)
      m.uniforms.o = p
      return m.uniforms
    })(),
    starObj = stars.o
  delete stars.o
  const pics = outs.map((m, a) => {
    const [x, y, w] = FR[a],
      h = (w * m.height) / m.width,
      g = new THREE.BufferGeometry(),
      t = new THREE.Texture(m)
    t.needsUpdate = true
    g.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(
        [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ].flatMap(([i, j]) => sky(x + (i * w) / 2, y + (j * h) / 2).toArray()),
        3,
      ),
    )
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2))
    g.setIndex([0, 1, 2, 0, 2, 3])
    const M = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: { m: { value: t }, a: { value: 0 } },
        vertexShader:
          'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
        fragmentShader:
          'uniform sampler2D m; uniform float a; varying vec2 u; void main(){ gl_FragColor=vec4(texture2D(m,u).rgb*1.12+.02,a); }',
      }),
    )
    M.frustumCulled = false
    world.scene.add(M)
    return M
  })
  // the star show follows the tour clock: logo, then photos
  const act = (T) => {
    const f0 = ss(21.2, 23, T)
    stars.A.value = ss(10.4, 12, T) * (1 - ss(30, 32, T))
    stars.L.value = f0 > 0 ? 1 - f0 : cl((T - 11.9) / 1.9)
    stars.P.value = f0 > 0 ? 1 - f0 : cl((T - 15) / 1.7)
    stars.F.value = 0.93 * ss(16.4, 17.4, T) * (1 - ss(20.6, 21.3, T))
    pics.forEach((p, a) => {
      const o = (p.material.uniforms.a.value =
        ss(16.3 + a * 0.15, 17.3 + a * 0.15, T) * (1 - ss(20.7, 21.6, T)) * 0.94)
      p.visible = o > 0.01
    })
    starObj.visible = stars.A.value > 0
  }

  // ---------- drawing ----------
  const mats = new Map(
      [world.scene, ...Object.values(rooms).map((r) => r.scene)].map((s) => {
        const M = new Set()
        s.traverse((o) => o.material && M.add(o.material))
        for (const d of Object.values(doors)) {
          M.delete(d.q.material)
          M.delete(d.p.material)
        }
        for (const m of M) {
          m.stencilFunc = THREE.EqualStencilFunc
          m.stencilRef = 1
        }
        return [s, { M, on: false }]
      }),
    ),
    through = (s, on) => {
      const m = mats.get(s)
      if (m.on !== on) {
        m.on = on
        for (const q of m.M) q.stencilWrite = on
      }
    }
  const p = V(0, 0, 0),
    f = V(0, 0, 0),
    t = V(0, 0, 0),
    toRoom = (r) => {
      rcam.projectionMatrix.copy(camera.projectionMatrix)
      rcam.projectionMatrixInverse.copy(camera.projectionMatrixInverse)
      rcam.matrix.multiplyMatrices(doors[r].I, camera.matrixWorld)
      rcam.matrixWorld.copy(rcam.matrix)
      rcam.matrixWorldInverse.copy(rcam.matrix).invert()
      rcam.position.setFromMatrixPosition(rcam.matrix)
    }
  const near = (n) => {
    if (camera.near !== n) {
      camera.near = n
      camera.updateProjectionMatrix()
    }
  }
  function draw(s) {
    U.uTime.value = s.T % 3600
    act(s.tour)
    camera.position.set(s.x, s.y, s.z)
    camera.aspect = s.w / s.h
    camera.fov = s.fov
    const cp = Math.cos(s.pitch)
    f.set(Math.sin(s.yaw) * cp, Math.sin(s.pitch), -Math.cos(s.yaw) * cp)
    camera.lookAt(t.copy(camera.position).add(f))
    camera.updateMatrixWorld()
    camera.near = 0
    let inside = '',
      best = '',
      bd = 1e9,
      dx = 0
    for (const [r, d] of Object.entries(doors)) {
      p.copy(camera.position).applyMatrix4(d.I)
      const D = rooms[r].D,
        fx = t.copy(f).transformDirection(d.I).x
      if (
        p.x > (fx > 0 ? -0.1 : 0.1) &&
        p.x < D.L &&
        Math.abs(p.z) < D.hz &&
        p.y > -1.2 &&
        p.y < D.h &&
        (s.room == null || s.room === r || (Math.abs(p.x) < 0.4 && inGap(d, p)))
      )
        inside = r
      const want =
        ss(s.fly ? 12 : 6.5, s.fly ? 7 : 2.6, Math.abs(p.x)) *
        ss(6, 3, Math.abs(p.z)) *
        (Math.abs(p.y - 1.6) < 3 ? 1 : 0)
      d.open += cl(want - d.open, -s.dt * 3, s.dt * 3)
      const q = p.length()
      if (q < bd) {
        bd = q
        best = r
        dx = p.x
      }
      for (const [h, k] of d.out) h.rotation.y = k * d.open * 2.6
      for (const [h, k] of d.in) h.rotation.y = -k * d.open * 2.6
      d.q.material.stencilWrite = d.p.material.stencilWrite = false
      d.g.visible = true
    }
    for (const r in rooms) if (r === inside || r === best) rooms[r].tick(s.T)
    gl.info.reset()
    gl.clear(true, true, true)
    const nr = bd < 9 ? 0.06 : 0.3
    if (inside) {
      const A = rooms[inside].scene,
        d = doors[inside],
        front = dx > 0.02,
        open = d.open > 0.01 && front
      d.p.visible = front
      /* half a step past the doorway its opening is in front of the eye, and must not cover the view */ near(
        0.06,
      )
      toRoom(inside)
      through(A, false)
      d.p.material.stencilWrite = open
      gl.render(A, rcam)
      if (open) {
        gl.clearDepth()
        d.g.visible = false
        near(Math.max(0.06, dx * 0.7))
        camera.updateMatrixWorld()
        world.near(camera.position)
        through(world.scene, true)
        gl.render(world.scene, camera)
      }
      d.p.visible = true
    } else {
      const d = doors[best],
        front = dx < -0.02,
        open = d.open > 0.01 && front
      d.q.visible = front
      near(nr)
      world.near(camera.position)
      through(world.scene, false)
      d.q.material.stencilWrite = open
      gl.render(world.scene, camera)
      if (open) {
        gl.clearDepth()
        toRoom(best)
        d.p.visible = false
        through(rooms[best].scene, true)
        gl.render(rooms[best].scene, rcam)
        d.p.visible = true
      }
      d.q.visible = true
    }
    return inside
  }
  const size = (w, h, k) => {
    gl.setPixelRatio(1)
    gl.setSize(Math.round(w * k), Math.round(h * k), false)
    U.uRes.value.set(Math.round(w * k), Math.round(h * k))
    stars.px.value = ((h * k) / 1080) * (small ? 0.8 : 1.15)
  }
  camera.position.copy(c0)
  camera.updateMatrixWorld()
  // waits, without blocking the page, until the graphics card has caught up
  const settle = async () => {
    const c = gl.getContext(),
      done = c.fenceSync(c.SYNC_GPU_COMMANDS_COMPLETE, 0)
    c.flush()
    while (c.clientWaitSync(done, 0, 0) === c.TIMEOUT_EXPIRED) {
      await new Promise((r) => setTimeout(r, 8))
      signal.throwIfAborted()
    }
    c.deleteSync(done)
    signal.throwIfAborted()
  }
  const scenes = [world.scene, ...Object.values(rooms).map((r) => r.scene)],
    pictures = new Set()
  for (const s of scenes) {
    s.traverse((o) => {
      for (const { value } of Object.values(o.material?.uniforms ?? {}))
        if (value?.isTexture && !value.isDepthTexture) pictures.add(value)
    })
  }
  for (const picture of pictures) {
    gl.initTexture(picture)
    await rest()
  }
  await settle()
  for (const s of scenes) {
    await rest()
    await gl.compileAsync(s, camera)
  }
  await settle()
  say(0.9)
  for (const program of gl.info.programs) {
    program.getUniforms()
    await rest()
  }
  // where the tour camera is at tour time T. It was framed for 16:9 (or 9:16); other windows see the same middle part
  const TR = tracks.map((k) => {
    const L = ['']
    let u = V(k[0](12), k[1](12), k[2](12))
    for (let i = 1; i <= 3300; i++) {
      const t = 12 + i * 0.02,
        v = V(k[0](t), k[1](t), k[2](t))
      L.push(passDoor(L[i - 1], u, v))
      u = v
    }
    return L
  })
  const cover = (fov, w, h) => {
    const B = h > w ? 9 / 16 : 16 / 9,
      A = w / h
    return A > B ? (Math.atan((Math.tan((fov * Math.PI) / 360) * B) / A) * 360) / Math.PI : fov
  }
  const tour = (T, w, h, sway = 1) => {
    const c = tracks[+(h > w)].map((f) => f(T))
    return {
      x: c[0] + Math.sin(T * 0.9) * 0.05 * sway,
      y: c[1] + Math.sin(T * 0.7) * 0.03 * sway,
      z: c[2],
      room: TR[+(h > w)][cl(Math.round((T - 12) * 50), 0, 3300)],
      yaw: c[3],
      pitch: c[4],
      fov: cover(c[5], w, h),
    }
  }
  const screen = new THREE.Box3().setFromObject(rooms.old.slides[0])
  return {
    draw,
    tour,
    launch: (L, w, h) => {
      const c = launch.at(L, w, h)
      return { ...c, fov: cover(c.fov, w, h) }
    },
    size,
    way,
    setArenaEvent: (event) => rooms.old.setArenaEvent(event),
    settle,
    slide: rooms.old.slide, // which event is on the screen of the Old Seminar Hall
    screen: [screen.min, screen.max].map((p) => p.applyMatrix4(doors.old.I.clone().invert())), // its corners
  }
}
