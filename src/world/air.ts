import * as T from 'three'
import { rng, smooth, TAU } from '../engine/math'
import { height, surface, waterLevel } from './terrain'

const particleVS = /* glsl */ `
attribute float phase;
attribute float radius;
attribute vec3 tone;
varying vec3 tint;
varying float strength;
uniform float span;
uniform float night;
uniform float t;
uniform float mode;
uniform float intensity;
void main(){
  vec3 p=position;
  float sparkle=.5+.5*sin(p.x*3.1+t*2.37+phase*37.4);
  if(mode<.5) {
    p.x+=sin(t*.44+phase*41.4)*.79+sin(t*.92+phase*27.3)*.153;
    p.y+=cos(t*.7+phase*57.2)*.22;
    p.z+=cos(t*.64+phase*52.85)*.47;
  }
  vec4 view=modelViewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*view;
  float dist=length(view.xyz);
  strength=(1.-smoothstep(11.,28.,dist))*smoothstep(.72,2.,dist);
  strength*=mode<.5? (.17+.83*night)*(.15+.85*sparkle)*intensity:intensity;
  tint=mode<.5?mix(vec3(1.,.945,.717),tone,night):tone;
  float px=radius*span/(.1+dist);
  gl_PointSize=clamp(px,1.3,96.);
}
`
const particleFS = /* glsl */ `
varying vec3 tint;
varying float strength;
void main(){
  vec2 a=gl_PointCoord*2.-1.;
  float r=dot(a,a);
  if (r>1.) discard;
  float core=(1.-smoothstep(0.,.052,r))*.98;
  float fade=pow(1.-sqrt(r),3.);
  gl_FragColor=vec4(tint+core*.32,(core+fade*.52)*strength);
}`

const mistVS = /* glsl */ `
attribute vec3 anchor;
attribute vec2 extent;
attribute float seed;
uniform float t;
uniform float strength;
varying vec2 coord;
varying float alpha;
varying float n;
void main(){
  vec3 p=anchor;
  p.x+=sin(seed+t*.135)*1.48;
  p.y+=sin(seed*2.3+t*.31)*.091;
  vec4 center=modelViewMatrix*vec4(p,1.);
  float d=length(center.xyz);
  alpha=strength*smoothstep(3.,10.,d)*(1.-smoothstep(33.,65.,d));
  coord=position.xy;n=seed;
  center.xy+=position.xy*extent;
  gl_Position=projectionMatrix*center;
}`
const mistFS = /* glsl */ `
varying vec2 coord;
varying float alpha;
varying float n;
uniform float t;
float hash(vec2 p){return fract(sin(dot(p,vec2(19.544,72.743)))*397.81);}
float noise(vec2 p){
  vec2 g=floor(p),a=fract(p);a=a*a*(3.-2.*a);
  return mix(mix(hash(g),hash(g+vec2(1.,0.)),a.x),mix(hash(g+vec2(0.,1.)),hash(g+1.),a.x),a.y);
}
void main() {
  vec2 uv=coord;
  float edge=dot(uv,uv);
  if(edge>1.)discard;
  float v=noise(uv*vec2(4.,2.)+vec2(n+t*.168,13.3+n));
  float w=noise(uv*vec2(14.,6.)+vec2(n+t*.36,n-t*.19));
  float a=pow(1.-edge,2.)*(.44+.56*v)*(.74+.26*w);
  gl_FragColor=vec4(.448,.707,.839,a*alpha);
}`

/** 远处的薄雾只在林间、山脚与岸线出现。近景不叠雾，避免抹掉面部细节。 */
export class IslandAir {
  root = new T.Group()
  private haze: T.Mesh
  private motes: T.Points
  private sparks: T.Points
  private light = new T.PointLight('#ff9d47', 0, 4.2, 1.83)
  private embers = new Float32Array(228 * 3)
  private threads: { mesh: T.Mesh; radius: number }[] = []
  private burstTime = 0
  private wave = 0
  private center = new T.Vector3()
  private contact = new T.Vector3()
  private uniform = { t: { value: 0 }, night: { value: 0 }, span: { value: 860 } }
  private random = rng(30517)
  constructor(low = false) {
    this.haze = this.mist(low ? 165 : 425)
    this.motes = this.dust(low ? 1100 : 3250)
    this.sparks = this.dust(228, true)
    this.sparks.frustumCulled = false
    this.root.add(this.motes, this.haze, this.sparks, this.light)
    for (let i = 0; i < 3; i++) {
      const count = 112
      const g = new T.BufferGeometry()
      const a = new Float32Array((count + 1) * 6)
      const idx: number[] = []
      for (let j = 0; j < count; j++) {
        const k = j * 2
        idx.push(k, k + 1, k + 3, k, k + 3, k + 2)
      }
      g.setAttribute('position', new T.BufferAttribute(a, 3).setUsage(T.DynamicDrawUsage))
      g.setIndex(idx)
      const mesh = new T.Mesh(
        g,
        new T.MeshBasicMaterial({
          color: i === 1 ? '#ffe9a6' : '#a2eee7',
          transparent: true,
          side: T.DoubleSide,
          depthWrite: false,
          blending: T.AdditiveBlending,
        })
      )
      mesh.frustumCulled = false
      mesh.visible = false
      this.threads.push({ mesh, radius: 0 })
      this.root.add(mesh)
    }
  }
  private dust(count: number, spark = false) {
    const g = new T.BufferGeometry(),
      rand = this.random
    const xyz: number[] = [],
      phases: number[] = [],
      radii: number[] = [],
      tone: number[] = []
    for (let i = 0; i < count; i++) {
      const x = -9 + rand() * 99,
        z = -66 + rand() * 114
      const y = Math.max(height(x, z), waterLevel(x, z)) + 0.36 + rand() ** 1.65 * 2.72
      xyz.push(x, y, z)
      phases.push(rand())
      radii.push((spark ? 0.134 : 0.065) + rand() ** 2 * 0.105)
      const k = rand()
      if (spark) tone.push(1, 0.31 + k * 0.59, 0.12 + k * 0.25)
      else tone.push(...(k > 0.45 ? [1, 0.86, 0.46] : [0.34, 0.9, 0.95]))
    }
    g.setAttribute('position', new T.BufferAttribute(spark ? this.embers : new Float32Array(xyz), 3))
    g.setAttribute('phase', new T.Float32BufferAttribute(phases, 1))
    g.setAttribute('radius', new T.Float32BufferAttribute(radii, 1))
    g.setAttribute('tone', new T.Float32BufferAttribute(tone, 3))
    const material = new T.ShaderMaterial({
      vertexShader: particleVS,
      fragmentShader: particleFS,
      uniforms: { ...this.uniform, mode: { value: spark ? 1 : 0 }, intensity: { value: 1 } },
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    })
    const points = new T.Points(g, material)
    points.renderOrder = 6
    return points
  }
  private mist(count: number) {
    const rand = this.random
    const pos: number[] = [],
      anchor: number[] = [],
      size: number[] = [],
      index: number[] = [],
      seed: number[] = []
    for (let i = 0; i < count; i++) {
      const x = -12 + rand() * 105,
        z = -66 + rand() * 120
      if (Math.hypot(x - 8.6, z + 19.5) < 7.1) continue
      const y = Math.max(height(x, z), waterLevel(x, z)) + 0.62 + rand() * 0.45
      const w = 4 + rand() * 5.93,
        h = 1.13 + rand() * 0.91,
        v = rand() * TAU
      const j = pos.length / 3
      for (const [u, t] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ]) {
        pos.push(u, t, 0)
        anchor.push(x, y, z)
        size.push(w, h)
        seed.push(v)
      }
      index.push(j, j + 1, j + 2, j, j + 2, j + 3)
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setAttribute('anchor', new T.Float32BufferAttribute(anchor, 3))
    g.setAttribute('extent', new T.Float32BufferAttribute(size, 2))
    g.setAttribute('seed', new T.Float32BufferAttribute(seed, 1))
    g.setIndex(index)
    const mat = new T.ShaderMaterial({
      vertexShader: mistVS,
      fragmentShader: mistFS,
      uniforms: { ...this.uniform, strength: { value: 0.3 } },
      transparent: true,
      depthWrite: false,
    })
    const mesh = new T.Mesh(g, mat)
    mesh.frustumCulled = false
    mesh.renderOrder = 4
    return mesh
  }
  ignite(pos: T.Vector3) {
    this.burstTime = 1.95
    this.center.copy(pos)
    this.light.position.copy(pos)
  }
  echo(pos: T.Vector3) {
    this.contact.copy(pos)
    this.wave = 1.78
  }
  private ripple(dt: number) {
    this.wave = Math.max(0, this.wave - dt)
    for (let j = 0; j < this.threads.length; j++) {
      const { mesh } = this.threads[j]
      const k = (1.78 - this.wave - j * 0.198) / 1.37
      mesh.visible = k > 0 && k < 1 && this.wave > 0
      if (!mesh.visible) continue
      const radius = 0.27 + 7 * (1 - (1 - k) ** 1.44)
      ;(mesh.material as T.MeshBasicMaterial).opacity = 0.64 * (1 - smooth(0.4, 1, k))
      const pos = mesh.geometry.getAttribute('position')
      for (let i = 0; i < pos.count / 2; i++)
        for (let layer = 0; layer <= 1; layer++) {
          const a = (i / 112) * TAU,
            r = radius + layer * 0.041
          const x = this.contact.x + Math.sin(a) * r,
            z = this.contact.z + Math.cos(a) * r
          const y = Math.max(waterLevel(x, z) + 0.12, surface(x, z) + 0.068)
          pos.setXYZ(i * 2 + layer, x, y + 0.31 * (1 - k) + 0.085 * Math.sin(a * 5 + k * 8), z)
        }
      pos.needsUpdate = true
    }
  }
  update(dt: number, time: number, night: number, phase: number, canvasHeight: number) {
    this.uniform.t.value = time
    this.uniform.night.value = night
    this.uniform.span.value = canvasHeight
    this.haze.visible = phase > 0.42
    ;(this.haze.material as T.ShaderMaterial).uniforms.strength.value =
      night * 0.28 + smooth(0.42, 0.54, phase) * 0.059
    if (this.wave > 0) this.ripple(dt)
    this.burstTime = Math.max(0, this.burstTime - dt)
    this.sparks.visible = this.burstTime > 0
    if (!this.sparks.visible) {
      this.light.intensity = 0
      return
    }
    const u = 1.95 - this.burstTime,
      pos = this.center
    this.light.intensity = 7.6 * (1 - smooth(0.12, 1.45, u)) * (0.9 + 0.12 * Math.sin(time * 47))
    const rad = smooth(0, 1.84, u)
    for (let i = 0; i < this.embers.length; i += 3) {
      const theta = i * 2.38071,
        spread = (0.12 + 0.6 * Math.sin(i * 3.22)) * Math.sqrt(u) * 1.52
      this.embers[i] = pos.x + Math.cos(theta) * spread - rad * 0.56
      this.embers[i + 1] = pos.y + 0.44 * Math.sin(i * 1.25) + u * (1.73 + 0.67 * Math.cos(i * 0.48)) - 0.36 * u * u
      this.embers[i + 2] = pos.z + Math.sin(theta) * spread
    }
    this.sparks.geometry.getAttribute('position').needsUpdate = true
    ;(this.sparks.material as T.ShaderMaterial).uniforms.intensity.value = 1 - smooth(0.27, 1.87, u)
  }
}
