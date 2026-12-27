import * as T from 'three'
import { clamp, rng } from '../engine/math'
import { waveAt } from '../buildings/swell'

const count = 80
/** 每一片尾流存下当时真正的船位、方向和航速，转弯后依旧留在水面。 */
export class Wake {
  root = new T.Group()
  private path: { x: number; z: number; yaw: number; power: number; age: number }[] = []
  private ribbon = new Float32Array(count * 4 * 3)
  private alpha = new Float32Array(count * 4 * 4)
  private foam = new T.BufferGeometry()
  private age = 0
  private spray = new T.BufferGeometry()
  private droplets = new Float32Array(150 * 3)
  private sizes = new Float32Array(150)
  private material: T.ShaderMaterial
  constructor() {
    const idx: number[] = []
    for (let i = 0; i < count - 1; i++)
      for (let j = 0; j < 2; j++) {
        const n = i * 4 + j * 2
        idx.push(n, n + 4, n + 5, n, n + 5, n + 1)
      }
    this.foam.setIndex(idx)
    this.foam.setAttribute('position', new T.BufferAttribute(this.ribbon, 3).setUsage(T.DynamicDrawUsage))
    this.foam.setAttribute('color', new T.BufferAttribute(this.alpha, 4).setUsage(T.DynamicDrawUsage))
    const material = new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
      forceSinglePass: true,
    })
    const strip = new T.Mesh(this.foam, material)
    strip.frustumCulled = false
    strip.renderOrder = 4
    this.root.add(strip)
    this.spray.setAttribute('position', new T.BufferAttribute(this.droplets, 3).setUsage(T.DynamicDrawUsage))
    this.spray.setAttribute('size', new T.BufferAttribute(this.sizes, 1).setUsage(T.DynamicDrawUsage))
    this.material = new T.ShaderMaterial({
      uniforms: { power: { value: 0 }, night: { value: 0 } },
      vertexShader: `
        attribute float size;uniform float power;varying float alpha;
        void main(){
          vec4 p=modelViewMatrix*vec4(position,1.);
          gl_Position=projectionMatrix*p;
          gl_PointSize=clamp(size*42./max(.1,-p.z),1.,15.);
          alpha=power*size;
        }`,
      fragmentShader: `
        varying float alpha;uniform float night;
        void main(){vec2 v=gl_PointCoord*2.-1.;float f=1.-smoothstep(.19,1.,dot(v,v));gl_FragColor=vec4(mix(vec3(.94,1.,1.),vec3(.39,.89,.97),night),min(1.,alpha*f));}`,
      transparent: true,
      depthWrite: false,
    })
    const points = new T.Points(this.spray, this.material)
    points.frustumCulled = false
    points.renderOrder = 5
    this.root.add(points)
  }
  clear() {
    this.path = []
    this.age = 0
    this.root.visible = false
  }
  update(x: number, z: number, yaw: number, speed: number, dt: number, time: number, night: number) {
    const power = clamp(Math.abs(speed) / 10)
    this.root.visible = true
    this.age += dt
    if (this.age >= 0.041 || !this.path.length) {
      this.age = 0
      this.path.unshift({ x, z, yaw, power, age: 0 })
      if (this.path.length > count) this.path.pop()
    }
    const r = this.ribbon,
      c = this.alpha,
      rand = rng(13055)
    for (let i = 0; i < this.path.length; i++) {
      const q = this.path[i]
      q.age += dt
      const u = q.age / 3.16,
        h = Math.sin(q.yaw),
        v = Math.cos(q.yaw)
      const sx = q.x - h * 0.62,
        sz = q.z + v * 0.62
      const opacity = (1 - clamp(u)) * 0.74 * q.power * (1 - night * 0.47)
      for (let j = 0; j < 4; j++) {
        const s = j < 2 ? -1 : 1,
          edge = j % 2
        const dist =
          s *
          (0.76 +
            q.age * 1.14 +
            (edge - 0.5) * (0.14 + rand() * 0.31 + u * 1.33) +
            0.11 * Math.sin(time * 1.67 + q.age * 5.2))
        const px = sx + v * dist,
          pz = sz + h * dist
        const a = i * 4 + j,
          b = a * 3,
          k = a * 4
        r[b] = px
        r[b + 1] = waveAt(px, pz, time) + 0.028
        r[b + 2] = pz
        c[k] = 0.62
        c[k + 1] = 0.9
        c[k + 2] = 0.978
        c[k + 3] = opacity * (edge ? 1 : 0.068) * (0.63 + rand() * 0.67)
      }
    }
    this.foam.setDrawRange(0, Math.max(0, this.path.length - 1) * 12)
    this.foam.getAttribute('position').needsUpdate = this.foam.getAttribute('color').needsUpdate = true
    const a = Math.sin(yaw),
      b = Math.cos(yaw)
    for (let i = 0; i < 150; i++) {
      const s = i % 2 === 0 ? -1 : 1,
        v = (time * (1.73 + rand()) + rand()) % 1
      const d = (0.5 + v * (0.65 + rand() * 0.7)) * s
      const h = 1.86 - v * power * 3.93 + rand() * 0.49
      const u = x + d * b + a * h,
        w = z + d * a - b * h
      this.droplets[3 * i] = u
      this.droplets[3 * i + 1] = waveAt(u, w, time) + (0.13 + rand() * 0.59) * power * 4 * v * (1 - v)
      this.droplets[3 * i + 2] = w
      this.sizes[i] = (0.34 + rand()) * (1 - v * v)
    }
    this.spray.getAttribute('position').needsUpdate = this.spray.getAttribute('size').needsUpdate = true
    this.material.uniforms.power.value = power
    this.material.uniforms.night.value = night
  }
}
