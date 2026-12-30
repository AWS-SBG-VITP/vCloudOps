// Take off, drawn live: the club rocket leaves the lawn and the camera climbs with it, through night clouds into space.
// The site plays a film of it instead when that is loaded; both start with the same view and ignite at the same moment.
// Everything follows from the launch time L in seconds, so the shot looks the same on every device.
import * as THREE from 'three'

export const LAUNCH_SECONDS = 6.6
const IGNITION = 0.7
const LIFTOFF = 1.35
const DUST = 46
const TRAIL = 40
const CLOUDS = 18
const ease = (a, b, x) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
const mix = (a, b, k) => a + (b - a) * k
const climb = (L) => (L > LIFTOFF ? 5.2 * (L - LIFTOFF) ** 2.55 : 0) // metres above the lawn

// Soft round puffs that always face the camera: dust on the lawn, smoke behind the rocket, clouds above.
function makePuffs(U, pad, shared) {
  const quad = new THREE.PlaneGeometry(1, 1)
  const geometry = new THREE.InstancedBufferGeometry()
  geometry.index = quad.index
  geometry.setAttribute('position', quad.attributes.position)
  geometry.setAttribute('uv', quad.attributes.uv)
  let s = 5
  const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647
  const data = [] // kind, angle, seed, place in its group
  const add = (kind, count) => {
    for (let i = 0; i < count; i++) data.push(kind, rnd() * Math.PI * 2, rnd(), (i + rnd()) / count)
  }
  add(2, CLOUDS)
  add(1, TRAIL)
  add(0, DUST)
  geometry.setAttribute('puff', new THREE.InstancedBufferAttribute(new Float32Array(data), 4))
  geometry.instanceCount = DUST + TRAIL + CLOUDS
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { ...shared, noise: U.uNoise, pad: { value: pad } },
    vertexShader: `attribute vec4 puff; uniform float L,H,fire; uniform vec3 pad; varying vec2 u; varying vec4 look; varying float ground;
void main(){ u=uv; vec3 at=pad; float size,a,seed=puff.z; vec2 way=vec2(cos(puff.y),sin(puff.y));
 if(puff.x<.5){ float age=L-${IGNITION.toFixed(2)}-puff.w*1.7, out1=1.-exp(-max(age,0.)/.95);
  at.xz+=way*(1.6+(12.+17.*seed)*out1); size=2.2+(5.+5.*fract(seed*7.))*out1; at.y+=size*.26+max(age,0.)*(.5+seed); a=smoothstep(0.,.3,age)*(1.-smoothstep(1.7,4.2,age))*.62; }
 else if(puff.x<1.5){ float y=puff.w*210., old=H-y; at.y+=y+1.; size=2.6+min(old,80.)*.11+seed*1.6; at.xz+=way*size*.25; a=smoothstep(2.,12.,old)*(1.-smoothstep(60.,170.,old))*.75*step(3.,y); }
 else { at+=vec3(way.x*(6.+90.*seed),205.+85.*puff.w,way.y*(6.+90.*seed)); size=75.+65.*fract(seed*5.); a=smoothstep(15.,80.,H)*.95; }
 vec4 v=viewMatrix*vec4(at,1.); float near=puff.x>1.5?smoothstep(8.,60.,-v.z):smoothstep(1.,7.,-v.z);
 float turn=puff.y+L*(seed-.5)*.5; vec2 p=mat2(cos(turn),-sin(turn),sin(turn),cos(turn))*position.xy*size; if(puff.x>1.5) p.y*=.55; v.xy+=p;
 ground=(inverse(viewMatrix)*v).y; look=vec4(seed,a*near,(puff.x>1.5?.35:1.)*fire*exp(-distance(at,pad+vec3(0.,H-2.,0.))/11.),min(puff.x,1.)); gl_Position=projectionMatrix*v; }`,
    fragmentShader: `uniform sampler2D noise; varying vec2 u; varying vec4 look; varying float ground;
void main(){ vec2 q=u-.5; float n=texture2D(noise,u*.42+look.x*7.).r*.6+texture2D(noise,u*1.1+look.x*3.).g*.4, d=length(q)+(.5-n)*.30; float a=smoothstep(.46,.08,d)*look.y*smoothstep(0.,1.6,ground); if(a<.004) discard;
 vec3 c=mix(vec3(.15,.08,.29),vec3(.50,.38,.80),clamp(n*.9+q.y*.7,0.,1.)); c=mix(c,c*.55+vec3(.34,.27,.46),look.w); // smoke and clouds catch more of the moon
 c+=vec3(1.5,.68,.22)*look.z*(.45+n); gl_FragColor=vec4(c,a); }`,
  })
  const mesh = new THREE.Mesh(geometry, material)
  mesh.renderOrder = 20
  return mesh
}

// The flame, a long quad that turns around the rocket's axis towards the camera, and a round glow around it.
function makeFire(U, pad, shared) {
  const flame = new THREE.PlaneGeometry(1, 1)
  const geometry = new THREE.BufferGeometry()
  const twice = (name, size) => {
    const one = Array.from(flame.attributes[name].array)
    geometry.setAttribute(name, new THREE.Float32BufferAttribute([...one, ...one], size))
  }
  twice('position', 3)
  twice('uv', 2)
  geometry.setAttribute('glow', new THREE.Float32BufferAttribute([0, 0, 0, 0, 1, 1, 1, 1], 1))
  geometry.setIndex([...flame.index.array, ...Array.from(flame.index.array, (i) => i + 4)])
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: { ...shared, noise: U.uNoise, pad: { value: pad } },
    vertexShader: `attribute float glow; uniform float H,fire,L; uniform vec3 pad; varying vec2 u; varying float g;
void main(){ u=uv; g=glow; vec3 base=pad+vec3(0.,H+1.1,0.); vec4 v;
 if(glow>.5){ v=viewMatrix*vec4(base-vec3(0.,1.6,0.),1.); v.xy+=position.xy*(17.+sin(L*47.)*.9)*(.35+.65*fire); v.z+=1.5; }
 else { vec2 to=normalize(cameraPosition.xz-base.xz+1e-4); vec3 side=vec3(-to.y,0.,to.x); float len=(9.+min(H*.05,7.))*fire; v=viewMatrix*vec4(base+side*position.x*4.6+vec3(0.,(position.y-.5)*len,0.),1.); }
 gl_Position=projectionMatrix*v; }`,
    fragmentShader: `uniform sampler2D noise; uniform float L,fire; varying vec2 u; varying float g;
void main(){ vec3 c; if(g>.5){ float d=length(u-.5)*2.; c=vec3(1.,.50,.17)*pow(max(0.,1.-d),2.6)*.75; }
 else { float x=abs(u.x-.5)*2., y=1.-u.y, n=texture2D(noise,vec2(u.x*.35,u.y*.30+L*2.3)).r-.5, w=mix(.40,.62,sqrt(y))*(1.-y*y*.75)+n*.26*y;
  float body=smoothstep(w,w*.25,x)*(1.-smoothstep(.35,1.,y+n*.35)), core=smoothstep(w*.55,0.,x)*(1.-smoothstep(.12,.72,y+n*.3)); c=vec3(1.,.42,.10)*body*1.1+vec3(1.,.86,.62)*core*1.2; }
 gl_FragColor=vec4(c*fire,1.); }`,
  })
  const mesh = new THREE.Mesh(geometry, material)
  mesh.renderOrder = 21
  return mesh
}

export function makeLaunch(U, rocket) {
  const pad = rocket.position.clone()
  const { uJet, uJetI } = rocket.material.uniforms
  const shared = { L: { value: 0 }, H: { value: 0 }, fire: uJetI }
  const effects = [makePuffs(U, pad, shared), makeFire(U, pad, shared)]
  for (const mesh of effects) {
    mesh.frustumCulled = false
    mesh.visible = false
  }
  const lamp = U.uL.value[6] // one of the canteen lamps becomes the light of the engines

  // Moves the rocket to launch time L and returns where the camera is.
  function at(L, w, h) {
    const H = climb(L)
    const fire = ease(IGNITION, IGNITION + 0.35, L)
    shared.L.value = L
    shared.H.value = H
    shared.fire.value = fire * (0.94 + 0.06 * Math.sin(L * 61))
    rocket.position.y = uJet.value.y = pad.y + H
    for (const mesh of effects) mesh.visible = true
    lamp.set(pad.x, H + 1.5, pad.z, 0.01 + 34 * fire)

    // on the lawn, then beside the rocket, then left behind below it
    const tall = h > w
    const follow = ease(2.3, 4.1, L)
    const behind = ease(5, 6.5, L)
    const near = tall ? 1.18 : 1
    const x = mix(-34.2, pad.x - 17 * near, follow)
    const z = mix(-64.4, pad.z - 14 * near, follow)
    const y = mix(1.3, H + mix(13, -34, behind), follow)
    const aim = H + mix(tall ? 6.6 : 7.4, mix(3, 9, behind), follow)
    const dx = pad.x - x
    const dz = pad.z - z
    const shake = fire * (1 - ease(1.5, 4.5, L)) * 0.0045
    return {
      x,
      y,
      z,
      room: '',
      yaw: Math.atan2(dx, -dz) + mix(tall ? 0.02 : 0.2, 0, follow) + Math.sin(L * 53) * shake,
      pitch: Math.atan2(aim - y, Math.hypot(dx, dz)) + Math.sin(L * 67) * shake,
      fov: mix(tall ? 74 : 58, tall ? 70 : 62, follow),
    }
  }
  return { effects, at }
}
