// The club's rocket, standing on the lawn exactly where the landing film leaves it. One mesh, one draw call.
// The landing and take off films are rendered with this same file, so the hand-over does not show.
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
const ORANGE = '#f08a16'
const SEAMS = [3.6, 4.9, 6.2, 7.75, 9.4, 11.2, 12.1] // rings where two sections are welded together

// ---------- paint: colours, logo and names, wrapped once around the body ----------
// Left to right = around, bottom to top = engines to nose.
function paintJob(W) {
  const H = W * 2
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const x = canvas.getContext('2d')
  const px = H / (TOP - LOW) // pixels in a metre, up
  const wide = W / (2 * Math.PI * R) / px // the same, around
  const y = (m) => H - (m - LOW) * px
  const band = (color, from, to, left = 0, width = 1) => {
    x.fillStyle = color
    x.fillRect(left * W, y(to), width * W, (to - from) * px)
  }
  band('#e9e6df', LOW, TOP)
  band(INK, 9.55, 10.45)
  band(INK, LOW, 2.75)
  band(ORANGE, 9.39, 9.55)
  band(ORANGE, 2.75, 2.95)
  band(ORANGE, 12.75, TOP)
  for (const side of [0, 0.5]) {
    band(INK, 3.1, 9.3, side + 0.335, 0.155)
    band(ORANGE, 3.1, 9.3, side + 0.325, 0.006)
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
    x.save()
    x.translate(0, y(5.15))
    x.rotate(-Math.PI / 2)
    x.font = `700 ${0.98 * px}px "Space Grotesk"`
    x.fillText('VIT PUNE', 0, 0, 3.7 * px)
    x.restore()
    // small print, as on a real rocket
    x.textAlign = 'left'
    x.font = `700 ${0.085 * px}px "Space Grotesk"`
    x.fillText('SBG-01', 0.72 * px, y(9.1))
    x.fillText('NO STEP', 0.72 * px, y(3.42))
    x.fillStyle = '#c8391f'
    for (const m of [3.75, 6.35]) {
      x.fillRect(0.72 * px, y(m), 0.2 * px, 0.045 * px)
      x.fillRect(0.72 * px, y(m) + 0.07 * px, 0.12 * px, 0.02 * px)
    }
    x.restore()
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = THREE.RepeatWrapping
  return texture
}

// ---------- skin: the graphics card works the wear into the paint once, then only the finished pictures are used ----------
const NOISE = `
const float PI=3.14159265,ROUND=${(2 * Math.PI * R).toFixed(4)},LOW=${LOW.toFixed(2)},LEN=${(TOP - LOW).toFixed(2)};
vec3 h3(vec3 p){ uvec3 q=uvec3(ivec3(p)+4000); q=q*1664525u+1013904223u; q.x+=q.y*q.z; q.y+=q.z*q.x; q.z+=q.x*q.y; q^=q>>16u; q.x+=q.y*q.z; q.y+=q.z*q.x; q.z+=q.x*q.y; return vec3(q)/4294967295.; }
float smooth3(vec3 p){ vec3 i=floor(p),f=fract(p),w=f*f*(3.-2.*f); float s=0.; for(int k=0;k<8;k++){ vec3 g=vec3(k&1,(k>>1)&1,k>>2),a=mix(1.-w,w,g); s+=a.x*a.y*a.z*dot(h3(i+g)*2.-1.,f-g); } return s; }
float fbm(vec3 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*smooth3(p); p=p*2.03+7.1; a*=.5; } return s*1.6+.5; }
// Erosion noise: waves that run across the slope, laid over each other. Every finer layer follows the slope the
// coarser ones left behind, so the lines branch the way water, or here hot air, cuts them.
vec3 gully(vec2 p,vec2 way,float n){ vec2 i=floor(p),f=fract(p); vec3 s=vec3(0.); float t=0.;
 for(int x=-1;x<=2;x++)for(int y=-1;y<=2;y++){ vec2 g=vec2(x,y),q=f-g-(h3(vec3(mod(i.x+g.x,n),i.y+g.y,n)).xy-.5)*.8; float k=exp(-dot(q,q)*2.),a=dot(q,way)*2.*PI; s+=k*vec3(cos(a),-sin(a)*way); t+=k; } return s/t; }
float erosion(vec2 p,float n){ vec3 h=vec3(0.); float a=.5; for(int i=0;i<5;i++){ h+=gully(p,normalize(vec2(1.-h.z*.3,h.y*.3)),n)*a; p*=2.; n*=2.; a*=.55; } return clamp(h.x*.62+.5,0.,1.); }
`
const FLAT = 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }'

// First picture: how high the skin stands (two channels, for the fine steps), where paint is gone, where soot sits.
const RELIEF = `varying vec2 u; ${NOISE}
float line(float d,float w){ return exp(-d*d/(w*w)); }
float door(vec2 m,vec2 at,vec2 s,out float inside){ vec2 q=vec2((fract(m.x/ROUND-at.x+.5)-.5)*ROUND,m.y-at.y); vec2 e=abs(q)-s+.05; float d=length(max(e,0.))+min(max(e.x,e.y),0.)-.05; inside=step(d,0.); return line(d,.008); }
void main(){ vec2 m=vec2(u.x*ROUND,LOW+u.y*LEN); float a=u.x*2.*PI; vec3 c=vec3(sin(a)*${R},m.y,cos(a)*${R});
 float h=0.,gone=0.,near=9.; float body=step(m.y,${SHOULDER.toFixed(1)});
 // thin metal over ribs is never quite flat
 float rib=pow(abs(sin(PI*u.x*28.)),.7)*pow(abs(sin(PI*m.y/.43)),.7); h-=.0026*rib*(.3+smooth3(c*1.7)+.5)*body; h+=.0022*smooth3(c*1.1);
 // welded rings, seams between the plates, rivets
 float ring[7]=float[7](${SEAMS.map((m) => m.toFixed(2)).join(',')}); float up=0.;
 for(int i=0;i<7;i++){ float d=m.y-ring[i]; near=min(near,abs(d)); h-=.0045*line(d,.009); h+=.0016*line(abs(d)-.022,.012); if(d>0.) up=float(i)+1.;
  vec2 r=vec2((fract(u.x*96.)-.5)*ROUND/96.,abs(d)-.062); h+=.0026*smoothstep(.014,.006,length(r)); }
 float s=(abs(fract(u.x*4.-.24-.5*mod(up,2.))-.5)-.5)*ROUND/4.; h-=.0035*line(s,.007)*body; near=min(near,mix(9.,abs(s),body));
 float in1,in2,in3; float d1=door(m,vec2(.055,8.55),vec2(.19,.27),in1),d2=door(m,vec2(.565,3.95),vec2(.22,.16),in2),d3=door(m,vec2(.30,10.95),vec2(.14,.2),in3); h-=.004*(d1+d2+d3); h+=.0012*(in1+in2+in3);
 // paint worn off: along the edges first, more at the engines and on the tip
 float e1=erosion(vec2(u.x*18.,m.y*1.35),18.),f=fbm(c*vec3(9.,5.,9.)),g=fbm(c*vec3(34.,21.,34.)); float hard=.34*exp(-near*near/.0016)+.30*smoothstep(3.3,2.,m.y)+.30*smoothstep(12.4,13.9,m.y)+.16*(d1+d2+d3);
 gone=smoothstep(.0,.05,hard+f*.62+g*.42-.93); h-=.0009*gone; h+=.00016*(fbm(c*60.)-.5);
 // soot: thick at the engines, combed upwards by the air, thin where the folded legs covered the skin
 float leg=abs(fract(u.x*4.+.5)-.5)*ROUND/4.,shade=smoothstep(.36,.27,leg)*smoothstep(6.05,5.95,m.y)*smoothstep(2.3,2.45,m.y);
 float soot=smoothstep(9.8,1.9,m.y); soot=clamp(soot*1.25+(e1-.5)*1.15*smoothstep(12.,7.,m.y)-.42+(f-.5)*.45,0.,1.); soot=max(soot,smoothstep(3.1,2.1,m.y)*.9)*(1.-.78*shade); soot=max(soot,smoothstep(12.2,14.,m.y+(e1-.5)*1.3)*.75);
 float q=clamp(h/.024+.5,0.,1.)*255.; gl_FragColor=vec4(floor(q)/255.,fract(q),gone,soot); }`

// Second and third picture: colour + roughness, and tilt + metal + soot.
const FINISH = `varying vec2 u; uniform sampler2D paint,relief; uniform vec2 size; uniform float part; ${NOISE}
vec4 at(vec2 d){ return texture2D(relief,u+d/size); } float high(vec2 d){ vec4 r=at(d); return (floor(r.x*255.+.5)+r.y)/255.*.024; }
void main(){ vec4 r=at(vec2(0.)); vec2 px=vec2(ROUND,LEN)/size; float a=u.x*2.*PI,y=LOW+u.y*LEN; vec3 c=vec3(sin(a)*${R},y,cos(a)*${R});
 float gone=r.z,bare=smoothstep(.45,.95,gone);
 if(part>.5){ vec2 t=vec2(high(vec2(-1.,0.))-high(vec2(1.,0.)),high(vec2(0.,-1.))-high(vec2(0.,1.)))/(2.*px); t=clamp(t,-1.,1.); gl_FragColor=vec4(sign(t)*sqrt(abs(t))*.5+.5,bare,r.w); return; }
 vec3 b=texture2D(paint,u).rgb; float dark=1.-smoothstep(.2,.5,dot(b,vec3(.3,.6,.1))),n=fbm(c*vec3(5.,1.1,5.)),run=erosion(vec2(u.x*40.,y*2.2),40.);
 float plate=h3(vec3(floor(u.x*4.-.24),floor(y/1.3),3.)).x; b*=1.-.05*plate; b*=1.-.16*smoothstep(.5,.85,n)*(1.-dark); b=mix(b,b*vec3(.80,.76,.70),smoothstep(.55,.9,run)*.38); // plates differ a little, rain left lines
 b=mix(b,vec3(.47,.47,.42),smoothstep(.05,.4,gone)); b=mix(b,vec3(.80,.80,.81),bare); // primer, then aluminium
 float rough=mix(.30,.40,dark)+.16*(n-.5)+.12*smoothstep(.5,.9,run); rough=mix(rough,.36+.2*n,bare); gl_FragColor=vec4(b,clamp(rough,.08,1.)); }`

// A small tile of scratches and grime for legs, fins and engines.
const GRIME = `varying vec2 u; ${NOISE}
void main(){ float a=u.x*2.*PI,b=u.y*2.*PI; vec3 c=vec3(cos(a),sin(a),cos(b))*1.6+vec3(0.,0.,sin(b)*1.6); gl_FragColor=vec4(erosion(vec2(u.x*6.,u.y*6.),6.),fbm(c*2.),fbm(c*7.),1.); }`

export async function bakeSkin(gl, W, rest) {
  const H = W * 2
  const paint = paintJob(W)
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2))
  quad.frustumCulled = false
  const scene = new THREE.Scene().add(quad)
  const camera = new THREE.Camera()
  const picture = (w, h, sharp) => {
    const filter = sharp ? THREE.NearestFilter : THREE.LinearFilter
    const target = new THREE.WebGLRenderTarget(w, h, {
      depthBuffer: false,
      generateMipmaps: !sharp,
      minFilter: sharp ? filter : THREE.LinearMipmapLinearFilter,
      magFilter: filter,
      wrapS: THREE.RepeatWrapping,
      wrapT: sharp || w !== h ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping,
    })
    target.texture.anisotropy = sharp ? 1 : 8
    return target
  }
  const draw = async (target, fragmentShader, uniforms = {}) => {
    const material = new THREE.ShaderMaterial({
      vertexShader: FLAT,
      fragmentShader,
      uniforms,
      depthTest: false,
      depthWrite: false,
    })
    quad.material = material
    gl.setRenderTarget(target)
    await gl.compileAsync(scene, camera) // the page keeps moving while the shader is made
    const strips = Math.ceil(target.height / 256) // in strips, so a slow phone keeps answering
    const mips = target.texture.generateMipmaps
    target.scissorTest = true
    for (let i = 0; i < strips; i++) {
      target.scissor.set(0, i * 256, target.width, 256)
      target.texture.generateMipmaps = mips && i === strips - 1
      gl.setRenderTarget(target)
      gl.render(scene, camera)
      gl.setRenderTarget(null)
      await rest()
    }
    material.dispose()
    return target.texture
  }
  const auto = gl.autoClear
  gl.autoClear = false
  const relief = picture(W, H, true)
  await draw(relief, RELIEF)
  const from = { paint: { value: paint }, relief: { value: relief.texture }, size: { value: new THREE.Vector2(W, H) } }
  const maps = {
    uSkin: { value: await draw(picture(W, H), FINISH, { ...from, part: { value: 0 } }) },
    uTilt: { value: await draw(picture(W, H), FINISH, { ...from, part: { value: 1 } }) },
    uGrime: { value: await draw(picture(256, 256), GRIME) },
  }
  gl.autoClear = auto
  relief.dispose()
  paint.dispose()
  quad.geometry.dispose()
  return maps
}

// ---------- material: how light behaves on paint, metal and soot (GGX, Smith and Fresnel) ----------
// FILM is set for the two films: there the sky, Earth and campus are really mirrored and the rocket shadows itself.
export function rocketMaterial(uniforms, defines = {}) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms,
    defines,
    vertexShader: `attribute vec3 tint,gloss; uniform vec3 uBase; uniform mat3 uTurn; varying vec3 n,w,o,l,vT,vG; varying vec2 vU;
void main(){ vU=uv; vT=tint; vG=gloss; l=position; vec4 q=modelMatrix*vec4(position,1.); w=q.xyz; o=(w-uBase)*uTurn; n=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*q; }`,
    fragmentShader: `varying vec3 n,w,o,l,vT,vG; varying vec2 vU; uniform sampler2D uSkin,uTilt,uGrime; uniform mat3 uTurn;
uniform vec3 uSunD,uSunE,uUp,uSide,uDown,uJet; uniform float uJetI,uHeat,uSoot,uOut;
#ifdef FILM
uniform samplerCube uCube; uniform float uCubeK,uShadeK,uRaw; // uRaw 1: linear light in and out, 0: the campus, which is drawn in screen colours
uniform highp sampler2D uShade; uniform mat4 uShadeM; uniform vec4 uAir;
float shaded(vec3 N){ vec4 q=uShadeM*vec4(w+N*.03,1.); float s=0.; for(int x=-2;x<=2;x++)for(int y=-2;y<=2;y++) s+=step(q.z-.0012,texture2D(uShade,q.xy+vec2(x,y)*.0007).r); return mix(1.,s/25.,uShadeK); }
vec3 cube(vec3 d,float k){ vec3 c=textureLod(uCube,d,k).rgb; return uRaw>.5?min(c,vec3(14.)):pow(c,vec3(2.2))*1.3; }
#endif
vec3 sky(vec3 d,float r){ float k=mix(.05,.7,r); vec3 c=mix(uDown,mix(uSide,uUp,smoothstep(0.,.8,d.y)),smoothstep(-k,k,d.y));
#ifdef FILM
 if(uCubeK>0.) c=mix(c,cube(d,r*6.),uCubeK);
#endif
 return c; }
vec2 split(float r,float nv){ vec4 q=r*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04); float a=min(q.x*q.x,exp2(-9.28*nv))*q.x+q.y; return vec2(-1.04,1.04)*a+q.zw; } // Karis: how much of the sky a surface mirrors
float shine(float nh,float nl,float nv,float a){ float a2=a*a,d=nh*nh*(a2-1.)+1.; return a2/(3.1416*d*d)*.5/(nl*sqrt(nv*nv*(1.-a2)+a2)+nv*sqrt(nl*nl*(1.-a2)+a2)+1e-4); }
void main(){ vec3 N=normalize(n),V=normalize(cameraPosition-w); bool inside=dot(N,V)<0.; if(inside) N=-N;
 float rg=vG.x,mt=vG.y,soot=0.,coat=0.,dim=1.; vec3 b=vT; float kind=vG.z;
 if(kind>.5&&kind<1.5){ vec4 s=texture2D(uSkin,vU),t=texture2D(uTilt,vU); b=pow(s.rgb,vec3(2.2)); rg=s.a; mt=t.b; soot=t.a; vec2 q=t.rg*2.-1.; q*=abs(q);
  vec3 m=N*uTurn,x=normalize(vec3(o.z,0.,-o.x)+1e-5),y=cross(m,x); N=normalize(uTurn*(m+x*q.x+y*q.y)); coat=.55*(1.-mt); }
 else { vec3 p=l*.55,k=abs(n*uTurn); vec3 g=k.x>max(k.y,k.z)?texture2D(uGrime,p.zy).rgb:k.y>k.z?texture2D(uGrime,p.xz).rgb:texture2D(uGrime,p.xy).rgb; b=pow(b,vec3(2.2));
  float low=smoothstep(6.,.6,o.y),worn=smoothstep(.62,.8,g.b*.55+g.r*.5)*(1.-mt); soot=clamp(low*.55+(g.r-.5)*.9*low+(g.g-.5)*.4,0.,1.)*(kind>1.5?.35:.8); b*=.78+.44*g.g; b=mix(b,vec3(.55),worn*.8); mt=mix(mt,.9,worn*.8); rg=clamp(rg+(g.r-.5)*.34+(g.b-.5)*.2,.1,1.);
  if(kind>1.5){ float v=vU.y+(g.g-.5)*.3; b=mix(mix(vec3(.30,.20,.13),vec3(.17,.12,.21),smoothstep(.15,.45,v)),mix(vec3(.12,.16,.26),vec3(.40,.38,.36),smoothstep(.55,.9,v)),smoothstep(.35,.62,v)); // metal that has been hot: blue, violet, straw
   float r=vU.x*2.*3.14159*56.,f=fwidth(r); vec3 side=normalize(cross(N,uTurn[1])+1e-5); N=normalize(N+side*cos(r)*.45*smoothstep(2.2,.5,f)); } // cooling pipes
  if(inside&&kind>1.5) b*=.25; dim=mix(1.,smoothstep(.35,1.25,length(o.xz))*.8+.2,smoothstep(2.1,1.7,o.y)*step(length(o.xz),1.1)); } // dark between the engines
 soot*=uSoot; b=mix(b,vec3(.030,.026,.024),soot*.90); rg=mix(rg,.88,soot*.85); mt*=1.-soot*.9; coat*=1.-soot;
 vec3 dx=dFdx(N),dy=dFdy(N); float a=clamp(sqrt(rg*rg*rg*rg+min(.5*(dot(dx,dx)+dot(dy,dy)),.18)),.02,1.); rg=sqrt(a); // no sparkling when small
 float nv=max(dot(N,V),.02),nl=max(dot(N,uSunD),0.); vec3 H=normalize(V+uSunD),F0=mix(vec3(.04),b,mt); float nh=max(dot(N,H),0.),fr=pow(1.-max(dot(V,H),0.),5.);
#ifdef FILM
 if(nl>0.) nl*=shaded(normalize(n));
#endif
 vec3 F=F0+(1.-F0)*fr,mirror=reflect(-V,N),E=uSunE*nl; vec3 c=(b*(1.-mt)*(1.-F)*.3183+shine(nh,nl,nv,a)*F)*E;
 vec3 round=mix(uDown,uUp,N.y*.5+.5)*.75+uSide*.25;
#ifdef FILM
 round=mix(round,cube(N,5.5),uCubeK);
#endif
 vec2 k=split(rg,nv); c+=(b*(1.-mt)*round+sky(mirror,rg)*(F0*k.x+k.y))*dim;
 if(coat>0.){ float f=.04+.96*pow(1.-nv,5.); vec3 M=normalize(n); if(inside) M=-M; M=normalize(mix(M,N,.4)); c=c*(1.-f*coat)+coat*(f*sky(reflect(-V,M),.06)*dim+shine(max(dot(M,H),0.),max(dot(M,uSunD),.001),max(dot(M,V),.02),.02)*(.04+.96*fr)*E); } // clear varnish
 vec3 j=uJet-w; float d=length(j),jl=max(dot(N,j/d)*.75+.25,0.)*(kind>1.5?.22:1.); c+=(b*(1.-mt*.6)+.03)*vec3(9.,4.2,1.5)*uJetI*jl/(1.+d*d*.22);
 if(kind>1.5){ float hot=smoothstep(1.,.0,vU.y); c+=vec3(6.,1.9,.45)*uJetI*(inside?1.6:.10*hot*hot); }
 c+=uHeat*vec3(1.9,.48,.12)*smoothstep(5.5,0.,o.y-.2)*(.3+.7*pow(1.-nv,1.5));
#ifdef FILM
 c=mix(uAir.rgb,c,exp(-distance(w,cameraPosition)*uAir.a)); if(uRaw>.5){ gl_FragColor=vec4(c,1.); return; }
#endif
 c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14); c=pow(clamp(c,0.,1.),vec3(1./2.2)); gl_FragColor=vec4(mix(c,vec3(.13,.05,.19),uOut*smoothstep(.30,.10,nv)),1.); }`,
  })
}

// ---------- shape ----------
// colour, then [roughness, metal, kind]; kind 1 = the painted skin, 2 = engine bell, 0 = everything else
const SKIN = [1, 1, 1, 0.4, 0, 1]
const BELL = [0.5, 0.45, 0.42, 0.3, 1, 2]
const DARK = [0.24, 0.25, 0.28, 0.5, 0.55, 0]
const STEEL = [0.74, 0.74, 0.77, 0.3, 1, 0]
const TITAN = [0.56, 0.54, 0.52, 0.42, 1, 0]
const WHITE = [0.9, 0.89, 0.86, 0.4, 0, 0]
const TRIM = [0.94, 0.54, 0.09, 0.4, 0, 0]

const HIP = new THREE.Vector3(0, 2.35, R + 0.06)
const FOOT = new THREE.Vector3(0, 0.12, 3.75)
const LEG = HIP.distanceTo(FOOT)
const OPEN = Math.PI / 2 + Math.atan2(HIP.y - FOOT.y, FOOT.z - HIP.z)
const UP = new THREE.Vector3(0, 1, 0)

// Every part, drawn at the origin of the thing that moves it: the body, a fin, a leg, a foot or a strut.
export function rocketParts() {
  const parts = []
  const add = (on, i, geometry, [r, g, b, ...gloss], more) => {
    const n = geometry.attributes.position.count
    const fill = (name, values) =>
      geometry.setAttribute(name, new THREE.Float32BufferAttribute(Array.from({ length: n }, () => values).flat(), 3))
    fill('tint', [r, g, b])
    fill('gloss', gloss)
    parts.push({ on, i, geometry, ...more })
  }
  const box = (...size) => new THREE.BoxGeometry(...size)
  const tube = (top, bottom, height, sides) => new THREE.CylinderGeometry(top, bottom, height, sides, 1)
  const lathe = (outline, sides) => new THREE.LatheGeometry(outline.map(([r, h]) => new THREE.Vector2(r, h)), sides)
  const pipe = (r, ...points) =>
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), 10, r, 7)

  // body and nose
  const outline = [
    [0, LOW],
    [R * 0.97, LOW],
    [R, LOW + 0.05],
    [R, SHOULDER],
  ]
  for (let i = 1; i <= 30; i++) {
    const t = i / 30
    outline.push([R * Math.sqrt(Math.max(0, 1 - t ** 2.1)) * (1 - 0.06 * t), SHOULDER + (TOP - SHOULDER) * t])
  }
  const body = lathe(outline, 72)
  const { position, uv } = body.attributes
  for (let i = 0; i < position.count; i++) uv.setY(i, (position.getY(i) - LOW) / (TOP - LOW))
  add('body', 0, body, SKIN)
  for (const m of [2.98, 9.36]) add('body', 0, new THREE.TorusGeometry(R, 0.028, 8, 72).rotateX(Math.PI / 2).translate(0, m, 0), DARK)

  // cable covers with their clamps, two blade aerials
  for (const a of [0.22, Math.PI + 0.22]) {
    add('body', 0, new THREE.CapsuleGeometry(0.085, 6.1, 4, 12).scale(1.15, 1, 0.8).translate(0, 6.12, R + 0.02).rotateY(a), WHITE)
    for (let k = 0; k < 7; k++) add('body', 0, box(0.29, 0.07, 0.1).translate(0, 3.3 + k * 0.95, R + 0.03).rotateY(a), DARK)
    add('body', 0, box(0.02, 0.2, 0.13).translate(0, 10.75, R + 0.03).rotateY(a + 0.5), DARK)
  }

  // engines: one in the middle, six around it, with their pipes
  const bell = [ // from the pipes down to the rim, turned round below so that its outside faces out
    [0.13, 1.08],
    [0.135, 1.0],
    [0.11, 0.93],
    [0.105, 0.89],
    [0.13, 0.82],
    [0.175, 0.7],
    [0.215, 0.55],
    [0.228, 0.53],
    [0.228, 0.5],
    [0.24, 0.46],
    [0.268, 0.28],
    [0.284, 0.12],
    [0.291, 0.03],
    [0.301, 0.02],
    [0.301, -0.01],
    [0.285, -0.01],
  ]
  add('body', 0, tube(R * 0.97, R * 0.93, 0.26, 48).translate(0, LOW - 0.1, 0), DARK)
  add('body', 0, new THREE.TorusGeometry(R * 0.93, 0.035, 8, 48).rotateX(Math.PI / 2).translate(0, LOW - 0.23, 0), STEEL)
  for (let i = 0; i < 7; i++) {
    const a = (i * Math.PI) / 3
    const r = i < 6 ? 0.62 : 0
    const [x, z] = [Math.sin(a) * r, Math.cos(a) * r]
    const one = lathe([...bell].reverse(), 30)
    const at = one.attributes
    for (let k = 0; k < at.uv.count; k++) at.uv.setY(k, (at.position.getY(k) + 0.01) / 1.09)
    add('body', 0, one.rotateY(a).translate(x, 0.92, z), BELL)
    add('body', 0, tube(0.15, 0.13, 0.12, 14).translate(x, 1.96, z), DARK)
    for (const k of [0.6, 2.6, 4.4]) {
      const [c, s] = [Math.cos(a + k), Math.sin(a + k)]
      add('body', 0, pipe(0.028, [x + c * 0.13, 1.9, z + s * 0.13], [x + c * 0.24, 1.72, z + s * 0.24], [x + c * 0.215, 1.5, z + s * 0.215]), STEEL)
    }
  }

  const strut = () => [
    [tube(0.088, 0.095, 0.46, 14).translate(0, 0.23, 0), WHITE],
    [tube(0.066, 0.066, 0.34, 14).translate(0, 0.6, 0), STEEL],
    [tube(0.048, 0.048, 0.26, 14).translate(0, 0.87, 0), STEEL],
  ]
  for (let i = 0; i < 4; i++) {
    // steering jets: a small pod with three nozzles
    const pod = (geometry, paint) => add('body', 0, geometry.translate(0, 10, R + 0.02).rotateY((i * Math.PI) / 2), paint)
    pod(box(0.3, 0.24, 0.12), DARK)
    pod(tube(0.03, 0.055, 0.09, 12).rotateX(-Math.PI / 2).translate(0, 0.02, 0.09), STEEL)
    for (const s of [-1, 1]) pod(tube(0.03, 0.055, 0.09, 12).rotateZ((s * Math.PI) / 2).translate(s * 0.18, 0, 0.01), STEEL)

    // steering fin: a frame filled with a lattice
    const [w, l, d] = [1.06, 1.2, 0.15]
    const plate = (geometry, paint = TITAN) => add('fin', i, geometry, paint)
    for (const s of [-1, 1]) {
      plate(box(0.045, l, d).translate((s * w) / 2, l / 2 + 0.14, 0))
      plate(box(w + 0.045, 0.045, d).translate(0, l / 2 + 0.14 + (s * l) / 2, 0))
    }
    for (const s of [-1, 1]) {
      for (let k = -3; k <= 3; k++) {
        // one thin plate at 45 degrees, cut where the frame is
        const shift = k * 0.3
        const from = Math.max(-w / 2, -l / 2 - shift)
        const to = Math.min(w / 2, l / 2 - shift)
        if (to - from < 0.06) continue
        const mid = (from + to) / 2
        plate(
          box((to - from) * Math.SQRT2, 0.02, d * 0.86)
            .rotateZ((s * Math.PI) / 4)
            .translate(mid, s * (mid + shift) + l / 2 + 0.14, 0),
        )
      }
    }
    plate(tube(0.09, 0.12, 0.34, 14).translate(0, 0.02, 0), STEEL)
    add('body', 0, box(0.36, 0.3, 0.14).translate(0, 9.98, R - 0.01).rotateY(((i + 0.5) * Math.PI) / 2), DARK)

    // leg: a tapered shell, orange inlay, hinge; then the foot and the three struts
    const shell = new THREE.Shape()
    shell.moveTo(-0.33, 0)
    for (const [x, y] of [
      [0.33, 0],
      [0.3, LEG * 0.5],
      [0.13, LEG * 0.97],
      [-0.13, LEG * 0.97],
      [-0.3, LEG * 0.5],
    ])
      shell.lineTo(x, y)
    add(
      'leg',
      i,
      new THREE.ExtrudeGeometry(shell, { depth: 0.1, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3 }).translate(0, 0, -0.05),
      WHITE,
    )
    add('leg', i, box(0.07, LEG * 0.7, 0.02).translate(0, LEG * 0.48, 0.083), TRIM)
    for (const s of [-1, 1]) add('leg', i, box(0.035, LEG * 0.62, 0.05).translate(s * 0.16, LEG * 0.4, -0.09), DARK)
    add('leg', i, tube(0.075, 0.075, 0.78, 14).rotateZ(Math.PI / 2), STEEL)
    const pad = [
      [0, 0.12],
      [0.1, 0.12],
      [0.13, 0.05],
      [0.36, 0.02],
      [0.46, -0.03],
      [0.48, -0.09],
      [0.44, -0.12],
      [0, -0.12],
    ]
    add('foot', i, lathe(pad, 28), DARK)
    for (const [geometry, paint] of strut()) add('strut', i, geometry, paint, { from: [0, 5.3, R - 0.02], along: 0.66, x: 0 })
    for (const s of [-1, 1])
      add('strut', i, tube(0.036, 0.036, 1, 10).translate(0, 0.5, 0), STEEL, {
        from: [s * 0.62, 2.62, R * 0.78],
        along: 0.5,
        x: s * 0.24,
      })
  }
  return parts
}

// Where a part is when the fins are out (0 to 1) and the legs are down (0 to 1).
export function placePart({ on, i, from, along, x }, fins, legs) {
  const M = new THREE.Matrix4()
  if (on === 'body') return M
  M.makeRotationY((i * Math.PI) / 2 + (on === 'fin' ? Math.PI / 4 : 0))
  const tilt = (angle, y, z) => new THREE.Matrix4().makeRotationX(angle).setPosition(0, y, z)
  if (on === 'fin') return M.multiply(tilt((fins * Math.PI * 0.98) / 2, 9.98, R - 0.02))
  const angle = legs * OPEN
  const leg = tilt(angle, HIP.y, HIP.z)
  if (on === 'leg') return M.multiply(leg)
  if (on === 'foot') {
    const at = new THREE.Vector3(0, LEG, 0).applyMatrix4(leg)
    const size = 0.2 + 0.8 * Math.min(1, legs)
    return M.multiply(tilt(((1 - legs) * Math.PI) / 2, at.y, at.z)).scale(new THREE.Vector3(size, size, size))
  }
  const start = new THREE.Vector3(...from)
  const way = new THREE.Vector3(x, LEG * along, 0).applyMatrix4(leg).sub(start)
  const length = way.length()
  const turn = new THREE.Quaternion().setFromUnitVectors(UP, way.normalize())
  return M.multiply(new THREE.Matrix4().compose(start, turn, new THREE.Vector3(1, length, 1)))
}

// ---------- the rocket on the lawn, in the night light of the film's last picture ----------
export async function makeRocket(U, gl, small, rest) {
  const maps = await bakeSkin(gl, small ? 512 : 1024, rest)
  const parts = []
  for (const part of rocketParts()) {
    await rest()
    const geometry = part.geometry.index ? part.geometry.toNonIndexed() : part.geometry
    parts.push(geometry.applyMatrix4(placePart(part, 1, 1)))
  }
  const v3 = (...v) => ({ value: new THREE.Vector3(...v) })
  const material = rocketMaterial({
    ...maps,
    uBase: { value: null }, // the rocket's own position, below
    uTurn: { value: new THREE.Matrix3() },
    uSunD: U.uSun,
    uSunE: v3(0.31, 0.28, 0.75),
    uUp: v3(0.12, 0.08, 0.32),
    uSide: v3(0.22, 0.11, 0.3),
    uDown: v3(0.13, 0.08, 0.16),
    uJet: v3(PAD[0], 0, PAD[2]),
    uJetI: { value: 0 }, // how bright the engines burn
    uHeat: { value: 0 },
    uSoot: { value: 1 },
    uOut: { value: 0.35 },
  })
  const rocket = new THREE.Mesh(mergeGeometries(parts), material)
  for (const part of parts) part.dispose()
  rocket.position.set(...PAD)
  material.uniforms.uBase.value = rocket.position
  return rocket
}
