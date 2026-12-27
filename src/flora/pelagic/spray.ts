import * as T from 'three'
import { clamp, mix, rng, smooth, TAU } from '../../engine/math'
import { waveAt } from '../../buildings/swell'
import type { Cetacean } from './model'

type Film = {
  owner: number
  x: number
  z: number
  age: number
  yaw: number
  power: number
  scale: number
  burst: boolean
  life: number
  phase: number
}
type Drop = {
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  age: number
  life: number
  size: number
  kind: number
}
const dark: [number, number, number] = [0.004, 0.063, 0.123]
const shade: [number, number, number] = [0.009, 0.193, 0.227]
const glow: [number, number, number] = [0.09, 0.77, 0.914]
const foam: [number, number, number] = [0.79, 0.96, 1]
type Ink = typeof dark
const mist: Ink = [0.86, 0.979, 1]
const edge: Ink = [0.27, 0.83, 0.97]
const temp = new T.Vector3(),
  normal = new T.Vector3()

/** 浪面网格与远海材质分开。不改海水深度，薄薄一层模拟水下轮廓和四散的浮沫。 */
class Surface {
  private size = 0
  private count = 0
  private readonly pos: Float32Array
  private readonly rgba: Float32Array
  private readonly last = new Int16Array(8)
  private readonly times = new Float32Array(8)
  private readonly indices: Uint16Array
  private readonly p: T.BufferAttribute
  private readonly c: T.BufferAttribute
  private readonly index: T.BufferAttribute
  private readonly geometry = new T.BufferGeometry()
  private readonly mesh: T.Mesh
  private t = 0
  private readonly crestTone: Ink = [...foam]

  constructor(
    root: T.Group,
    private low: boolean
  ) {
    const cap = low ? 4300 : 8870
    this.pos = new Float32Array(cap * 3)
    this.rgba = new Float32Array(cap * 4)
    this.indices = new Uint16Array(cap * 6)
    this.p = new T.BufferAttribute(this.pos, 3).setUsage(T.DynamicDrawUsage)
    this.c = new T.BufferAttribute(this.rgba, 4).setUsage(T.DynamicDrawUsage)
    this.index = new T.BufferAttribute(this.indices, 1).setUsage(T.DynamicDrawUsage)
    this.geometry.setAttribute('position', this.p)
    this.geometry.setAttribute('color', this.c)
    this.geometry.setIndex(this.index)
    this.mesh = new T.Mesh(
      this.geometry,
      new T.MeshBasicMaterial({
        side: T.DoubleSide,
        transparent: true,
        depthWrite: false,
        forceSinglePass: true,
        vertexColors: true,
      })
    )
    this.mesh.name = '鲸影与碎浪'
    this.mesh.frustumCulled = false
    this.mesh.visible = false
    this.mesh.renderOrder = 5
    root.add(this.mesh)
  }
  begin(t: number, night: number) {
    this.size = this.count = 0
    this.last.fill(-1)
    this.t = t
    for (let i = 0; i < 3; i++) this.crestTone[i] = mix(foam[i], glow[i], smooth(0.03, 0.81, night))
  }
  private v(x: number, z: number, clr: Ink, opacity: number, rise = 0.032) {
    const i = this.size++
    this.pos[i * 3] = x
    this.pos[i * 3 + 1] = waveAt(x, z, this.t) + rise
    this.pos[i * 3 + 2] = z
    const j = i * 4
    this.rgba[j] = clr[0]
    this.rgba[j + 1] = clr[1]
    this.rgba[j + 2] = clr[2]
    this.rgba[j + 3] = opacity
    return i
  }
  private quad(a: number, b: number, c: number, d: number) {
    const i = this.count,
      s = this.indices
    s[i] = a
    s[i + 1] = b
    s[i + 2] = c
    s[i + 3] = a
    s[i + 4] = c
    s[i + 5] = d
    this.count += 6
  }
  /** 以水面与每个椭圆断面的交点生成贴身涌浪，绕弯、抬头、收尾都会改变交线。 */
  private crest(body: Cetacean) {
    const scale = body.size
    const color = this.crestTone
    const samples = body.cross
    for (let side = -1; side <= 1; side += 2) {
      let prev = -1
      for (let j = 0; j < samples.length; j++) {
        const { center, right, up } = samples[j]
        const radius = Math.hypot(right.y, up.y)
        if (radius < 0.012) {
          prev = -1
          continue
        }
        const phase = Math.atan2(right.y, up.y)
        let h = waveAt(center.x, center.z, this.t) - center.y
        if (Math.abs(h) > radius + 0.073) {
          prev = -1
          continue
        }
        let a = 0
        for (let i = 0; i < 2; i++) {
          a = phase + Math.acos(clamp(h / radius, -1, 1)) * side
          temp.copy(center).addScaledVector(right, Math.sin(a)).addScaledVector(up, Math.cos(a))
          h = waveAt(temp.x, temp.z, this.t) - center.y
        }
        normal.copy(right).setY(0).normalize().multiplyScalar(side)
        const pulse =
          0.74 + 0.22 * Math.sin(3.71 * j + this.t * 12.01 + side) + 0.16 * Math.sin(1.67 * j - this.t * 7.51)
        const distance = 0.093 * scale ** 0.72 * pulse
        const dx = normal.x * distance,
          dz = normal.z * distance
        const strength = pulse * smooth(1.22, 0.91, Math.abs(h / radius))
        const x = temp.x,
          z = temp.z
        const index = this.v(x - 0.26 * dx, z - 0.26 * dz, color, 0.17 * strength, 0.036)
        this.v(x + 0.29 * dx, z + 0.29 * dz, color, 0.89 * strength, 0.045 + 0.027 * strength)
        this.v(x + 1.69 * dx, z + 1.69 * dz, edge, 0, 0.027)
        if (prev >= 0) {
          this.quad(prev, prev + 1, index + 1, index)
          this.quad(prev + 1, prev + 2, index + 2, index + 1)
        }
        prev = index
      }
    }
  }

  /** 尾柄近乎竖直时，水线不再沿体侧延伸，改为绕尾柄一圈窄小的涡流。 */
  private whirl(body: Cetacean) {
    if (!body.large || body.fluke.y < 0.18 || this.size + 164 > this.p.count) return
    const cross = body.cross
    for (let j = 1; j < cross.length; j++) {
      const a = cross[j - 1],
        b = cross[j]
      if (a.z < 0.18) continue
      const u = a.center.y - waveAt(a.center.x, a.center.z, this.t)
      const v = b.center.y - waveAt(b.center.x, b.center.z, this.t)
      if (u > 0 || v <= 0) continue
      const k = -u / (v - u)
      const x = mix(a.center.x, b.center.x, k),
        z = mix(a.center.z, b.center.z, k)
      normal.lerpVectors(a.right, b.right, k).setY(0)
      const width = normal.length()
      normal.normalize()
      const length = mix(a.up.length(), b.up.length(), k) * 1.25
      const n = this.low ? 18 : 32
      const gain = smooth(0.18, 0.84, body.fluke.y)
      for (let i = 0; i <= n; i++) {
        const angle = (i / n) * TAU
        const surge = 0.61 + 0.23 * Math.sin(this.t * 8.39 + angle * 5) + 0.19 * Math.sin(this.t * 11.74 - angle * 12)
        const left = Math.cos(angle),
          along = Math.sin(angle)
        const ox = normal.x * left * width - normal.z * along * length
        const oz = normal.z * left * width + normal.x * along * length
        const r = 1.09 + 0.27 * surge
        this.v(x + ox * 0.71, z + oz * 0.71, this.crestTone, 0.12 * gain, 0.044)
        const id = this.v(x + ox * r, z + oz * r, this.crestTone, 0.78 * gain * surge, 0.063 + 0.079 * surge)
        this.v(x + ox * (r + 0.62), z + oz * (r + 0.62), edge, 0, 0.033)
        if (i) {
          this.quad(id - 4, id - 3, id, id - 1)
          this.quad(id - 3, id - 2, id + 1, id)
        }
      }
      break
    }
  }

  shadow(animal: Cetacean, visibility: number) {
    if (visibility < 0.025 || this.size + 342 >= this.p.count) return
    const p = animal.mesh.position
    const scale = visibility * (animal.large ? 0.36 : 0.68)
    const offset = Math.max(0, p.y) * 0.25
    let prev = -1
    for (const row of animal.cross) {
      const x = row.center.x + offset,
        z = row.center.z - offset * 0.7
      const w = row.right.x,
        d = row.right.z
      const strength = scale * smooth(1.25, 1.04, Math.abs(row.z))
      const index = this.v(x - 1.3 * w, z - 1.3 * d, shade, 0)
      this.v(x - 0.81 * w, z - 0.81 * d, dark, strength * 0.79)
      this.v(x + 0.81 * w, z + 0.81 * d, dark, strength * 0.79)
      this.v(x + 1.3 * w, z + 1.3 * d, shade, 0)
      if (prev >= 0) for (let k = 0; k < 3; k++) this.quad(prev + k, prev + k + 1, index + k + 1, index + k)
      prev = index
    }
    const outline = (x: number, y: number, z: number, clr: Ink, opacity: number, fluke = false) => {
      if (fluke) temp.set(x, y, z - 1.021).applyMatrix4(animal.mesh.skeleton.bones[5].matrixWorld)
      else {
        const bone = animal.mesh.skeleton.bones[x < 0 ? 6 : 7]
        temp.set(x, y, z).sub(bone.position).applyMatrix4(bone.matrixWorld)
      }
      return this.v(temp.x + offset, temp.z - offset * 0.7, clr, opacity)
    }
    for (let side = -1; side <= 1; side += 2) {
      const a = outline(0.14 * side, -0.11, -0.56, dark, scale * 0.64)
      outline(0.45 * side, -0.22, -0.35, dark, scale * 0.59)
      outline(0.61 * side, -0.25, -0.07, shade, scale * 0.17)
      outline(0.21 * side, -0.16, -0.28, dark, scale * 0.69)
      this.quad(a, a + 1, a + 2, a + 3)
      const reach = animal.large ? 0.51 : 0.38
      const b = outline(0, -0.013, 0.998, dark, scale * 0.79, true)
      outline(0.22 * side, -0.031, 1.079, dark, scale * 0.73, true)
      outline(reach * side, -0.031, 1.268, shade, scale * 0.41, true)
      outline(0, -0.018, 1.138, dark, scale * 0.78, true)
      this.quad(b, b + 1, b + 2, b + 3)
    }
    if (animal.mesh.visible) {
      this.crest(animal)
      this.whirl(animal)
    }
  }

  /** 双股气柱的内芯细而亮，外层带着湿气扩散。剩余雾滴继续留在刚才呼气的水域。 */
  plume(p: T.Vector3, age: number, yaw: number) {
    if (this.size + 1104 > this.p.count) return
    const loops = this.low ? 6 : 9
    const segments = this.low ? 8 : 12
    const strength = smooth(0.01, 0.22, age) * smooth(1.88, 0.75, age)
    const reach = 4.34 * smooth(0.0, 0.68, age)
    for (let side = -1; side <= 1; side += 2)
      for (let layer = 0; layer < (this.low ? 2 : 4); layer++) {
        const radiusScale = this.low ? 0.64 + layer * 0.69 : 0.37 + 0.41 * layer
        const density = this.low ? 0.32 - 0.17 * layer : [0.27, 0.138, 0.074, 0.032][layer]
        for (let j = 0; j <= segments; j++) {
          const u = j / segments
          const spread = (0.084 + 0.63 * u * u) * side
          const x = p.x + spread * Math.cos(yaw) - 0.38 * u * u + 0.094 * Math.sin(u * 19 - this.t * 13) * u
          const z = p.z + spread * Math.sin(yaw) + 0.126 * Math.cos(u * 14 - this.t * 6) * u
          const y = p.y + u * reach * (1 + 0.08 * side + 0.027 * layer)
          const radius = (0.054 + 0.37 * u + 0.19 * u * u) * radiusScale
          const alpha = strength * density * (0.82 + 0.21 * Math.cos(u * 33 - this.t * 11)) * smooth(1, 0.21, u)
          for (let k = 0; k <= loops; k++) {
            const a = (k / loops) * TAU
            const d =
              radius * (0.91 + 0.25 * Math.sin(a * 3 + u * 11 - this.t * 5) + 0.19 * Math.sin(u * 23.4 + a * 1.49))
            const i = this.v(x + d * Math.cos(a), z + d * Math.sin(a), mist, alpha)
            this.pos[i * 3 + 1] = y
            if (j && k) this.quad(i - 1, i, i - loops - 1, i - loops - 2)
          }
        }
      }
  }

  /** 同一只海豚两侧的尾流沿历史采样点连续铺开，跳跃后留下的水痕不和下一段尾流相连。 */
  skim(m: Film) {
    if (this.size + 12 >= this.p.count) return
    const a = clamp(m.age / m.life),
      s = Math.sin(m.yaw),
      c = Math.cos(m.yaw)
    const k = m.scale,
      w = (0.17 + 0.59 * a) * k,
      h = m.power * (1 - a)
    const color = this.crestTone
    for (let side = -1; side <= 1; side += 2) {
      const offset = side * (w + 0.037 * Math.sin(a * 7 + m.phase)) * k ** 0.14
      const x = m.x + c * offset,
        z = m.z + s * offset
      const width = side * (0.071 + 0.073 * a + 0.036 * Math.sin(m.phase * 2.7)) * k
      const ox = width * c,
        oz = width * s
      const rank = m.owner * 2 + (side === 1 ? 1 : 0)
      const prev = this.last[rank]
      const power = h * (0.41 + 0.196 * Math.sin(1.7 * m.phase + this.t * 0.79))
      const start = this.v(x - ox, z - oz, color, 0)
      this.v(x - 0.27 * ox, z - 0.27 * oz, color, power * 0.46, 0.043)
      this.v(x + 0.28 * ox, z + 0.28 * oz, color, power, 0.061)
      this.v(x + ox, z + oz, color, 0)
      if (
        prev >= 0 &&
        this.times[rank] - m.age < 0.163 &&
        (x - this.pos[prev * 3]) ** 2 + (z - this.pos[prev * 3 + 2]) ** 2 < 2.31
      ) {
        for (let i = 0; i < 3; i++) this.quad(prev + i, prev + i + 1, start + i + 1, start + i)
      }
      this.last[rank] = start
      this.times[rank] = m.age
    }
  }
  burst(m: Film) {
    if (this.size + 268 >= this.p.count) return
    const a = clamp(m.age / m.life),
      power = m.power * (1 - a)
    const crown = smooth(0.005, 0.051, a) * smooth(0.38, 0.112, a)
    const n = this.low ? 18 : 32
    const color = this.crestTone
    const radius = (0.19 + Math.sqrt(a) * 1.44) * m.scale
    const width = (0.043 + power * 0.22) * m.scale
    let base = this.size
    for (let i = 0; i <= n; ++i) {
      const u = i / n,
        angle = TAU * u
      const c = Math.cos(angle),
        s = Math.sin(angle)
      const noise = Math.sin(7 * angle + m.phase + a * 3) * 0.51 + 0.32 * Math.sin(13 * angle + 1.23)
      const r = radius * (1 + 0.082 * noise)
      const x = m.x + r * c,
        z = m.z + r * s
      const fade = power * (0.5 + 0.49 * noise)
      const w = width * (1 + 0.27 * noise)
      this.v(x - w * c, z - w * s, glow, 0, 0.042)
      this.v(x, z, color, fade, 0.069 + 0.058 * power)
      this.v(x + w * c, z + w * s, color, 0, 0.042)
      if (i) {
        const j = base + 3 * i
        this.quad(j - 3, j, j + 1, j - 2)
        this.quad(j - 2, j + 1, j + 2, j - 1)
      }
    }
    if (crown > 0.01) {
      base = this.size
      for (let i = 0; i <= n; ++i) {
        const angle = (i / n) * TAU
        const c = Math.cos(angle),
          s = Math.sin(angle)
        const height =
          (0.076 + 0.41 * (0.5 + 0.5 * Math.sin(angle * 7.72 + m.phase * 1.43)) ** 3) * crown * m.power * m.scale
        const r = (0.14 + 1.39 * a) * m.scale * (1 + 0.31 * Math.sin(angle * 4.61 + m.phase))
        this.v(m.x + r * c, m.z + r * s, color, 0.43 * power, 0.029)
        this.v(m.x + (r + 0.88 * height) * c, m.z + (r + 0.88 * height) * s, color, 0.071 * power, 0.058 + height)
        if (i) {
          const j = base + 2 * i
          this.quad(j - 2, j, j + 1, j - 1)
        }
      }
    }
  }
  end() {
    this.mesh.visible = this.count > 0
    if (!this.mesh.visible) return
    this.geometry.setDrawRange(0, this.count)
    for (const a of [this.p, this.c, this.index]) {
      a.clearUpdateRanges()
      a.addUpdateRange(0, a === this.index ? this.count : this.size * a.itemSize)
      a.needsUpdate = true
    }
  }
}

/** 动态水珠共享点池。入水碎滴用重力积分，呼气偏向下风，夜里的浮游光点贴着浪面移动。 */
export class Spray {
  private readonly surface: Surface
  private readonly droplets: Drop[] = []
  private readonly rings: Film[] = []
  private readonly points: T.Points
  private readonly vertices: T.BufferAttribute
  private readonly style: T.BufferAttribute
  private random = rng(784569)
  private cursor = 0
  private next = 0
  private t = 0
  private night = 0
  private scale = { value: 710 }

  constructor(
    root: T.Group,
    private low: boolean
  ) {
    this.surface = new Surface(root, low)
    const total = low ? 270 : 663
    for (let i = 0; i < total; i++)
      this.droplets.push({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, age: 99, life: 0, size: 0, kind: 0 })
    for (let i = 0; i < (low ? 47 : 128); i++)
      this.rings.push({ owner: 0, x: 0, z: 0, age: 99, life: 0, yaw: 0, power: 0, scale: 0, burst: false, phase: 0 })
    this.vertices = new T.BufferAttribute(new Float32Array(total * 3), 3).setUsage(T.DynamicDrawUsage)
    this.style = new T.BufferAttribute(new Float32Array(total * 4), 4).setUsage(T.DynamicDrawUsage)
    const mat = new T.ShaderMaterial({
      uniforms: { magnify: this.scale },
      vertexShader: `
        attribute vec4 spray;
        uniform float magnify;
        varying vec4 style;
        void main(){
          style=spray;
          vec4 p=modelViewMatrix*vec4(position,1.);
          gl_Position=projectionMatrix*p;
          float halo=spray.z>1.5?2.74:1.;
          gl_PointSize=clamp(magnify*spray.x*halo/max(.1,-p.z),1.1,69.);
        }
      `,
      fragmentShader: `
        varying vec4 style;
        void main(){
          vec2 uv=gl_PointCoord*2.-1.;
          float r=dot(uv,uv);
          float soft=min(style.z,1.);
          float a=(1.-smoothstep(.057+.31*(1.-soft),1.,r))*style.y;
          if(style.z>1.5)a=(.94*exp(-21.*r)+.32*exp(-3.41*r))*style.y;
          vec3 tone=mix(vec3(.94,.99,1.),vec3(.24,.96,1.),style.w);
          gl_FragColor=vec4(tone,a);
        }
      `,
      transparent: true,
      depthWrite: false,
    })
    const g = new T.BufferGeometry()
    g.setAttribute('position', this.vertices)
    g.setAttribute('spray', this.style)
    this.points = new T.Points(g, mat)
    this.points.frustumCulled = false
    this.points.visible = false
    this.points.name = '跃浪 · 飞沫与呼吸水汽'
    this.points.renderOrder = 6
    root.add(this.points)
  }

  clear() {
    for (const d of this.droplets) d.age = 99
    for (const m of this.rings) m.age = 99
    this.points.visible = false
    this.surface.begin(0, 0)
    this.surface.end()
    this.cursor = this.next = 0
    this.random = rng(784569)
  }

  begin(time: number, dt: number, night: number, camera: T.Camera) {
    this.t = time
    this.night = night
    this.surface.begin(time, night)
    this.scale.value = clamp(
      (typeof innerHeight === 'undefined' ? 720 : innerHeight) * camera.projectionMatrix.elements[5] * 0.52,
      314,
      1620
    )
    for (const m of this.rings) m.age += dt
    for (const d of this.droplets) d.age += dt
  }
  shadow(animal: Cetacean, visibility: number) {
    this.surface.shadow(animal, visibility)
  }
  plume(at: T.Vector3, age: number, yaw: number) {
    this.surface.plume(at, age, yaw)
  }
  private drop(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    size: number,
    kind: number,
    life: number
  ) {
    const d = this.droplets[this.cursor]
    this.cursor = (this.cursor + 1) % this.droplets.length
    d.x = x
    d.y = y
    d.z = z
    d.vx = vx
    d.vy = vy
    d.vz = vz
    d.size = size
    d.kind = kind
    d.age = 0
    d.life = life
  }
  trail(x: number, z: number, yaw: number, scale: number, power: number, burst = false, owner = 3) {
    const s = this.rings[this.next]
    this.next = (this.next + 1) % this.rings.length
    s.x = x
    s.z = z
    s.yaw = yaw
    s.scale = scale
    s.power = power
    s.burst = burst
    s.owner = owner
    s.age = 0
    s.phase = this.random() * TAU
    s.life = burst ? 1.67 : 1.04 + 0.56 * this.night
    if (!burst && this.night > 0.22) {
      for (let i = 0; i < (this.low ? 2 : 5); i++) {
        const a = this.random() * TAU,
          r = (0.17 + 0.27 * this.random()) * scale
        const glow = power * scale * (0.024 + 0.065 * this.random())
        this.drop(
          x + Math.cos(a) * r,
          0,
          z + Math.sin(a) * r,
          0.072 * Math.cos(a),
          0,
          0.072 * Math.sin(a),
          glow,
          3,
          1.16 + this.random() * 0.54
        )
      }
    }
  }
  splash(x: number, z: number, yaw: number, scale: number, power: number) {
    this.trail(x, z, yaw, scale, power, true)
    const total = Math.round((this.low ? 31 : 65) * power)
    const y = waveAt(x, z, this.t)
    for (let i = 0; i < total; i++) {
      const a = this.random() * TAU
      const l = 0.15 * scale * this.random(),
        u = Math.cos(a),
        v = Math.sin(a)
      const push = (0.43 + this.random() * 2.57) * scale
      const speed = (1.74 + this.random() * 2.47) * power
      const spatter = this.random() * 0.94
      this.drop(
        x + u * l,
        y + 0.04,
        z + v * l,
        u * push + 0.82 * Math.sin(yaw),
        speed,
        v * push - 0.82 * Math.cos(yaw),
        (0.024 + 0.055 * spatter) * scale,
        0,
        0.26 + speed * 0.23
      )
    }
  }
  /** 鲸尾后缘抬离水面时，两侧流下不同长度的水珠。 */
  drain(body: Cetacean, amount: number) {
    const bone = body.mesh.skeleton.bones[5]
    for (let i = 0; i < amount; i++) {
      const side = this.random() < 0.5 ? 1 : -1
      const u = this.random(),
        x = side * (0.06 + 0.434 * u)
      const z = 1.198 + 0.1 * Math.sin(u * 1.45)
      temp.set(x, -0.041, z - 1.021).applyMatrix4(bone.matrixWorld)
      if (temp.y < 0.14) continue
      this.drop(
        temp.x,
        temp.y,
        temp.z,
        (this.random() - 0.5) * 0.49,
        -0.09 - 0.47 * this.random(),
        (this.random() - 0.5) * 0.48,
        0.032 + 0.058 * this.random(),
        4,
        0.69 + 0.26 * this.random()
      )
    }
  }
  breathe(p: T.Vector3, large: boolean, amount: number, yaw = 0) {
    const r = this.random
    const scale = large ? 1 : 0.171
    for (let i = 0; i < Math.round(amount * (this.low ? 0.52 : 1)); i++) {
      const side = r() < 0.5 ? 1 : -1
      this.drop(
        p.x + (r() - 0.5) * 0.064 * scale,
        p.y,
        p.z + (r() - 0.5) * 0.059 * scale,
        (side * (0.16 + 0.68 * r()) - 0.21) * scale + (large ? 0.92 * Math.sin(yaw) : 0),
        large ? 6.58 + 3.68 * r() : 1.31 + 1.61 * r(),
        (r() - 0.5) * 1.71 * scale - (large ? 0.96 * Math.cos(yaw) : 0),
        large ? 0.068 + 0.195 * r() : 0.035 + 0.067 * r(),
        large ? 2 : 1,
        large ? 1.15 + r() * 0.97 : 0.31 + r() * 0.33
      )
    }
  }

  end() {
    for (let i = 0; i < this.rings.length; i++) {
      const m = this.rings[(i + this.next) % this.rings.length]
      if (m.age >= m.life) continue
      if (m.burst) this.surface.burst(m)
      else this.surface.skim(m)
    }
    this.surface.end()
    let count = 0
    for (const d of this.droplets) {
      if (d.age >= d.life) continue
      const a = d.age,
        t = a / d.life
      const haze = d.kind === 2,
        light = d.kind === 3
      const x = d.x + d.vx * a - (haze ? 0.45 * a * a : 0),
        z = d.z + d.vz * a
      const y = light ? waveAt(x, z, this.t) + 0.058 : d.y + a * (d.vy - (d.kind === 1 ? 2.45 : 4.905) * a)
      if (!light && y < -0.029) continue
      const size = d.size * (haze ? 0.53 + t * 2.17 : light ? 1 - 0.6 * t : 1 - 0.49 * t)
      const alpha = light
        ? (1 - t) * this.night * 0.77
        : haze
          ? 0.29 * (1 - t * t)
          : d.kind === 1
            ? 0.44 * (1 - t)
            : d.kind === 4
              ? 0.68 * (1 - t * t)
              : 0.94 * (1 - t * t)
      this.vertices.setXYZ(count, x, y, z)
      this.style.setXYZW(count, size, alpha, light ? 2 : haze || d.kind === 1 ? 1 : 0, light ? 1 : this.night * 0.61)
      count++
    }
    this.points.visible = count > 0
    if (count) {
      this.points.geometry.setDrawRange(0, count)
      for (const a of [this.vertices, this.style]) {
        a.clearUpdateRanges()
        a.addUpdateRange(0, count * a.itemSize)
        a.needsUpdate = true
      }
    }
  }
}
