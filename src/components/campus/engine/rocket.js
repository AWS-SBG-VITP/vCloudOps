// The club's rocket, standing on the lawn exactly where the landing clip leaves it. One mesh, one draw call.
// Sizes are metres, y = 0 is the grass.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { LOGO } from './signs.js'

const PAD = [-10, 0, -55]
const R = 1.02 // body radius
const LOW = 1.95 // bottom of the body
const SHOULDER = 10.3 // where the nose begins
const TOP = 14
const INK = '#1a2230'
const ORANGE = '#ff9414'

// The paint job, wrapped once around the body: left to right = around, bottom to top = engines to nose.
async function paintJob(rest) {
  const W = 1024
  const H = 2048
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const x = canvas.getContext('2d', { willReadFrequently: true })
  const px = H / (TOP - LOW) // pixels in a metre, up
  const wide = W / (2 * Math.PI * R) / px // the same, around
  const y = (m) => H - (m - LOW) * px
  let s = 9
  const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647

  x.fillStyle = '#f0ece3'
  x.fillRect(0, 0, W, H)
  x.fillStyle = INK
  x.fillRect(0, y(10.45), W, 0.9 * px)
  x.fillRect(0, y(2.75), W, 0.8 * px)
  x.fillStyle = ORANGE
  x.fillRect(0, y(9.55), W, 0.16 * px)
  x.fillRect(0, y(2.95), W, 0.2 * px)
  x.fillRect(0, 0, W, y(12.75))
  for (const side of [0, 0.5]) {
    x.fillStyle = INK
    x.fillRect((side + 0.335) * W, y(9.3), W * 0.155, 6.2 * px)
    x.fillStyle = ORANGE
    x.fillRect((side + 0.325) * W, y(9.3), W * 0.006, 6.2 * px)
    // logo and names
    const L = 1.55 * px
    x.save()
    x.translate((side + 0.19) * W, 0)
    x.scale(wide, 1)
    x.fillStyle = '#161d26'
    x.beginPath()
    x.roundRect(-L / 2, y(9.2), L, L, L * 0.13)
    x.fill()
    x.save()
    x.translate(-L * 0.4, y(9.2) + L * 0.1)
    x.scale((L * 0.8) / 9, (L * 0.8) / 9)
    x.fillStyle = '#42b4ff'
    x.fill(new Path2D(LOGO), 'evenodd')
    x.restore()
    x.textAlign = 'center'
    x.textBaseline = 'middle'
    x.fillStyle = '#161d26'
    x.font = `700 ${0.42 * px}px "Space Grotesk"`
    x.fillText('AWS SBG', 0, y(7.35))
    x.translate(0, y(5.15))
    x.rotate(-Math.PI / 2)
    x.font = `700 ${0.98 * px}px "Space Grotesk"`
    x.fillText('VIT PUNE', 0, 0, 3.7 * px)
    x.restore()
  }
  // panel lines and rivets
  x.lineWidth = 1.5
  for (const m of [3.6, 4.9, 6.2, 7.75, 9.4, 11.2, 12.1]) {
    x.fillStyle = 'rgba(20,24,34,.42)'
    x.fillRect(0, y(m) - 0.75, W, 1.5)
    x.fillStyle = 'rgba(20,24,34,.35)'
    for (let i = 0; i < 96; i++) x.fillRect((i * W) / 96, y(m) + 4.5, 2, 2)
  }
  x.fillStyle = 'rgba(20,24,34,.22)'
  for (const u of [0.06, 0.31, 0.56, 0.81]) x.fillRect(u * W - 0.75, y(9.4), 1.5, 6.4 * px)
  // soot from the engines, then rain streaks
  for (let i = 0; i < 900; i++) {
    if (!(i % 90)) await rest()
    const u = rnd() * W
    const h = (0.4 + rnd() * rnd() * 4.6) * px
    const w = 2 + rnd() * 13
    const g = x.createLinearGradient(0, H, 0, H - h)
    g.addColorStop(0, `rgba(28,20,22,${0.05 + rnd() * 0.09})`)
    g.addColorStop(1, 'rgba(28,20,22,0)')
    x.fillStyle = g
    x.fillRect(u, H - h, w, h)
  }
  for (let i = 0; i < 260; i++) {
    x.fillStyle = `rgba(60,44,40,${rnd() * 0.05})`
    x.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 2.5, 20 + rnd() * 210)
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = THREE.RepeatWrapping
  texture.anisotropy = 8
  return texture
}

// [red, green, blue, roughness, metal]; a negative red means "use the paint job"
const PAINT = [-1, 0, 0, 0.36, 0]
const DARK = [0.2, 0.21, 0.25, 0.5, 0.6]
const STEEL = [0.62, 0.62, 0.66, 0.32, 0.85]
const BELL = [0.34, 0.3, 0.3, 0.35, 0.9]
const WHITE = [0.92, 0.9, 0.86, 0.42, 0]
const TRIM = [1, 0.56, 0.08, 0.4, 0]

function shape() {
  const parts = []
  const add = (geometry, [r, g, b, rough, metal], ...moves) => {
    for (const move of moves) geometry.applyMatrix4(move)
    const n = geometry.attributes.position.count
    const fill = (name, values) =>
      geometry.setAttribute(
        name,
        new THREE.Float32BufferAttribute(Array.from({ length: n }, () => values).flat(), values.length),
      )
    fill('tint', [r, g, b])
    fill('gloss', [rough, metal])
    parts.push(geometry)
  }
  const box = (...size) => new THREE.BoxGeometry(...size)
  const tube = (top, bottom, height, sides, open) =>
    new THREE.CylinderGeometry(top, bottom, height, sides, 1, Boolean(open))
  const turn = (angle) => new THREE.Matrix4().makeRotationY(angle)
  const tilt = (angle, up, out) => new THREE.Matrix4().makeRotationX(angle).setPosition(0, up, out)

  // body and nose
  const outline = [
    [0, LOW],
    [R * 0.97, LOW],
    [R, LOW + 0.06],
    [R, SHOULDER],
  ]
  for (let i = 1; i <= 22; i++) {
    const t = i / 22
    outline.push([
      R * Math.sqrt(Math.max(0, 1 - t ** 2.1)) * (1 - 0.06 * t),
      SHOULDER + (TOP - SHOULDER) * t,
    ])
  }
  const body = new THREE.LatheGeometry(
    outline.map(([r, h]) => new THREE.Vector2(r, h)),
    48,
  )
  const { position, uv } = body.attributes
  for (let i = 0; i < position.count; i++) uv.setY(i, (position.getY(i) - LOW) / (TOP - LOW))
  add(body, PAINT)
  for (const a of [0, Math.PI]) add(box(0.13, 6.3, 0.16).translate(0, 6.1, R + 0.03), WHITE, turn(a + 0.22))

  // engines: one in the middle, six around it
  const bell = [
    [0.1, 1.05],
    [0.12, 0.98],
    [0.1, 0.9],
    [0.17, 0.72],
    [0.235, 0.5],
    [0.275, 0.25],
    [0.29, 0],
  ].map(([r, h]) => new THREE.Vector2(r, h))
  add(tube(R * 0.96, R * 0.93, 0.3, 32).translate(0, LOW - 0.1, 0), DARK)
  for (let i = 0; i < 7; i++) {
    const a = (i * Math.PI) / 3
    const r = i < 6 ? 0.62 : 0
    add(new THREE.LatheGeometry(bell, 18).translate(Math.sin(a) * r, 0.92, Math.cos(a) * r), BELL)
    add(tube(0.07, 0.07, 0.4, 8).translate(Math.sin(a) * r + 0.1, 1.75, Math.cos(a) * r), STEEL)
  }

  const foldedOut = tilt((Math.PI / 2) * 0.98, 9.98, R - 0.02)
  const hip = new THREE.Vector3(0, 2.35, R + 0.06)
  const foot = new THREE.Vector3(0, 0.12, 3.75)
  const leg = hip.distanceTo(foot)
  const open = Math.PI / 2 + Math.atan2(hip.y - foot.y, foot.z - hip.z)
  const legOut = tilt(open, hip.y, hip.z)
  const strutTop = new THREE.Vector3(0, 5.3, R - 0.02)
  const strut = new THREE.Vector3(0, leg * 0.62, 0).applyMatrix4(legOut).sub(strutTop)
  for (let i = 0; i < 4; i++) {
    const side = turn((i * Math.PI) / 2)
    const corner = turn((i * Math.PI) / 2 + Math.PI / 4)
    add(tube(0.1, 0.1, 0.1, 14).rotateX(Math.PI / 2), DARK, tilt(0, 10, R + 0.02), side) // steering jet

    // steering fin: a grid of thin plates
    const w = 1.02
    const l = 1.16
    for (let k = 0; k <= 5; k++) {
      add(box(0.03, l, 0.13).translate((k / 5 - 0.5) * w, l / 2 + 0.12, 0), DARK, foldedOut, corner)
      add(box(w + 0.03, 0.03, 0.13).translate(0, (k / 5) * l + 0.12, 0), DARK, foldedOut, corner)
    }
    add(box(0.2, 0.26, 0.2), STEEL, foldedOut, corner)

    // leg, its foot and its strut
    const shin = tube(0.12, 0.27, leg, 4).rotateY(Math.PI / 4).scale(1.25, 1, 0.55).translate(0, leg / 2, 0)
    add(shin, WHITE, legOut, side)
    add(box(0.05, leg * 0.8, 0.04).translate(0, leg * 0.45, 0.13), TRIM, legOut, side)
    add(tube(0.42, 0.5, 0.12, 16), DARK, tilt(0, foot.y, foot.z), side)
    add(
      tube(0.075, 0.075, strut.length(), 10).translate(0, strut.length() / 2, 0),
      STEEL,
      tilt(Math.atan2(strut.z, strut.y), strutTop.y, strutTop.z),
      side,
    )
  }
  const merged = mergeGeometries(parts)
  for (const part of parts) part.dispose()
  return merged
}

// The night light of the clip's last picture: a soft moon, light from the sky and ground, and a mirror of the sky.
export async function makeRocket(U, rest) {
  const map = await paintJob(rest)
  const material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { map: { value: map }, uSun: U.uSun, fire: { value: 0 } }, // fire: how bright the engines burn
    vertexShader: `attribute vec3 tint; attribute vec2 gloss; varying vec3 n,w,vT; varying vec2 u,vG; varying float up;
void main(){ u=uv; up=max(position.y,0.)+1.4*max(0.,length(position.xz)-1.1); vT=tint; vG=gloss; vec4 q=modelMatrix*vec4(position,1.); w=q.xyz; n=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*q; }`,
    fragmentShader: `varying vec3 n,w,vT; varying vec2 u,vG; varying float up; uniform sampler2D map; uniform vec3 uSun; uniform float fire;
const vec3 MOON=vec3(.10,.09,.24),UP=vec3(.12,.08,.32),SIDE=vec3(.22,.11,.30),DOWN=vec3(.13,.08,.16);
vec3 env(vec3 d){ return mix(mix(SIDE,UP,smoothstep(0.,.75,d.y)),DOWN,smoothstep(.06,-.22,d.y)); }
void main(){ vec3 N=normalize(n),V=normalize(cameraPosition-w),p=texture2D(map,u).rgb; if(dot(N,V)<0.) N=-N;
 float rg=vG.x,mt=vG.y; vec3 b=pow(vT.r<0.?p:vT,vec3(2.2)),H=normalize(V+uSun);
 float nl=max(dot(N,uSun),0.),nv=max(dot(N,V),.03),nh=max(dot(N,H),0.),a=rg*rg,q=nh*nh*(a*a-1.)+1.;
 vec3 F0=mix(vec3(.045),b,mt),F=F0+(1.-F0)*pow(1.-max(dot(V,H),0.),5.);
 vec3 c=b*(1.-mt)*(nl*MOON+mix(DOWN,UP,N.y*.5+.5)*.75+SIDE*.25)+min(a*a/(3.14*q*q),30.)*F*nl*MOON*.25/(nv+.2);
 c+=(F0+(1.-F0)*pow(1.-nv,5.)*(1.-rg*.6))*env(reflect(-V,N))*(1.-rg*.55);
 c+=(b+.05)*vec3(2.6,1.05,.32)*fire*exp(-up*.42)*(.65-.35*N.y);
 c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14); c=pow(clamp(c,0.,1.),vec3(1./2.2));
 gl_FragColor=vec4(mix(c,vec3(.15,.045,.21),smoothstep(.34,.12,nv)*.55),1.); }`,
  })
  const rocket = new THREE.Mesh(shape(), material)
  rocket.position.set(...PAD)
  return rocket
}
