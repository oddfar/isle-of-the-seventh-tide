import * as T from 'three'
import { Sculpt } from '../../actors/shape'
import { clamp, damp, mix, smooth, TAU } from '../../engine/math'
import { Anatomy } from './anatomy'
import type { Form } from './forms'
import { fishMaterial, paletteRange } from './paint'

export type Link = number | [前段骨骼: number, 后段骨骼: number, 权重: number]
export type JointMix = Link | [前段骨骼: number, 后段骨骼: number, 权重: number, 折翼骨骼: number, 折翼权重: number]
export type Beat = {
  time: number
  phase: number
  effort: number
  vent: number
  fan: number
  pulse: number
  night: number
  suspended: number
  tug: number
}
type JointUpdate = (frame: Beat) => void

/** 统一的皮肤标记。体表沿鱼体绕行，鳃盖跟随表面色，鳍膜保留逐顶点的厚薄。 */
export const mark = { plain: 0, body: 1, gill: 2, iris: 3, glass: 4, glint: 5, metal: 6, fin: 7 } as const

export class Layer extends Sculpt {
  private readonly joints: number[] = []
  private readonly weights: number[] = []
  private readonly coat: number[] = []
  private readonly alpha: number[] = []
  constructor(
    readonly anatomy: Anatomy,
    readonly transparent: boolean
  ) {
    super()
  }

  skin(i: number, bind: JointMix, tag: number = mark.plain, h = 0, glow = 0, opacity = 1, u?: number) {
    const j = i * 4
    const a = typeof bind === 'number' ? bind : bind[0]
    const b = typeof bind === 'number' ? 0 : bind[1]
    const t = typeof bind === 'number' ? 0 : clamp(bind[2])
    const third = typeof bind !== 'number' && bind.length === 5 ? bind : undefined
    const fold = third ? clamp(third[4]) : 0
    this.joints[j] = a
    this.joints[j + 1] = b
    this.joints[j + 2] = third?.[3] ?? 0
    this.joints[j + 3] = 0
    this.weights[j] = (1 - t) * (1 - fold)
    this.weights[j + 1] = t * (1 - fold)
    this.weights[j + 2] = fold
    this.weights[j + 3] = 0
    this.coat[j] = tag
    this.coat[j + 1] = u ?? this.anatomy.along(this.xyz[i * 3 + 2])
    this.coat[j + 2] = h
    this.coat[j + 3] = glow
    this.alpha[i] = opacity
  }
  bindFrom(first: number, bind: Link, tag: number = mark.plain, glow = 0) {
    for (let i = first; i < this.count; i++) this.skin(i, bind, tag, 0, glow)
  }
  make() {
    const g = new T.BufferGeometry()
    // 末端硬鳍条有半径，截齐最后几百分之一毫米，保证静止时从上唇到尾端正好一米。
    for (let i = 2; i < this.xyz.length; i += 3) this.xyz[i] = clamp(this.xyz[i], -50, 50)
    g.setAttribute('position', new T.Float32BufferAttribute(this.xyz, 3))
    g.setIndex(this.indices)
    g.computeVertexNormals()
    if (!this.transparent) this.smoothCheeks(g)
    // 颜色预留高光余量，骨骼权重按整数总和归一。鳞片和眼周仍有足够色阶。
    const channels = this.transparent ? 4 : 3
    const rgba = new Uint16Array(this.count * channels)
    const normals = new Int16Array(this.count * 3)
    const weights = new Uint16Array(this.count * 4)
    const source = g.attributes.normal.array
    for (let i = 0; i < this.count; i++) {
      for (let j = 0; j < 3; j++) {
        rgba[channels * i + j] = Math.round(65535 * clamp(this.rgb[3 * i + j] / paletteRange))
        normals[3 * i + j] = Math.round(32767 * clamp(source[3 * i + j], -1, 1))
      }
      if (channels === 4) rgba[4 * i + 3] = Math.round(65535 * clamp(this.alpha[i]))
      const c = Math.round(this.weights[4 * i + 2] * 65535)
      const b = Math.min(65535 - c, Math.round(this.weights[4 * i + 1] * 65535))
      weights[4 * i] = 65535 - b - c
      weights[4 * i + 1] = b
      weights[4 * i + 2] = c
    }
    g.setAttribute('color', new T.BufferAttribute(rgba, channels, true))
    g.setAttribute('normal', new T.BufferAttribute(normals, 3, true))
    g.setAttribute('skinIndex', new T.Uint8BufferAttribute(this.joints, 4))
    g.setAttribute('skinWeight', new T.BufferAttribute(weights, 4, true))
    g.setAttribute('coatMark', new T.Float32BufferAttribute(this.coat, 4))
    // 关节始终在图形处理器上变形，原始雕刻数组在绑定后可直接释放。
    this.xyz.length = this.rgb.length = this.indices.length = 0
    this.joints.length = this.weights.length = this.coat.length = this.alpha.length = 0
    return g
  }

  private smoothCheeks(g: T.BufferGeometry) {
    const shape = this.anatomy
    const n = g.attributes.normal
    const p = new T.Vector3(),
      q = new T.Vector3()
    for (let i = 0; i < this.count; i++) {
      const tag = this.coat[4 * i],
        depth = this.coat[4 * i + 3]
      if (tag !== mark.gill || depth > 0.93) continue
      const x = this.xyz[3 * i],
        z = this.xyz[3 * i + 2]
      const h = this.coat[4 * i + 2],
        s = Math.sign(x) * Math.sqrt(Math.max(0, 1 - h * h))
      const rx = shape.at(z, 2),
        ry = shape.at(z, 3)
      const dx = (shape.at(z + 0.06, 2) - shape.at(z - 0.06, 2)) / 0.12
      const dy = (shape.at(z + 0.06, 1) - shape.at(z - 0.06, 1)) / 0.12
      const dh = (shape.at(z + 0.06, 3) - shape.at(z - 0.06, 3)) / 0.12
      p.set(ry * s, rx * h, -dx * ry * s * s - (dy + dh * h) * rx * h).normalize()
      q.fromBufferAttribute(n, i)
      if (p.dot(q) < 0) p.negate()
      p.lerp(q, smooth(0.0, 0.93, depth)).normalize()
      n.setXYZ(i, p.x, p.y, p.z)
    }
  }
}

export class ReefRig {
  readonly root = new T.Group()
  readonly mouth = new T.Object3D()
  readonly bones: T.Bone[] = []
  readonly rest: T.Vector3[] = []
  readonly actions: JointUpdate[] = []
  readonly body: Layer
  readonly fins: Layer
  readonly anatomy: Anatomy
  readonly night = { value: 0 }
  readonly pulse = { value: 0 }
  readonly head: number
  private readonly spine: number[] = []
  private readonly origin: number
  private readonly beat: Beat = {
    time: 0,
    phase: 0,
    effort: 0,
    vent: 0,
    fan: 0,
    pulse: 0,
    night: 0,
    suspended: 0,
    tug: 0,
  }
  private breath = 0
  private first = true
  constructor(
    readonly form: Form,
    readonly low: boolean
  ) {
    this.root.name = form.name
    this.mouth.name = form.name + ' · 唇尖'
    this.anatomy = new Anatomy(form)
    this.body = new Layer(this.anatomy, false)
    this.fins = new Layer(this.anatomy, true)
    this.origin = form.cheek[1] + 0.19
    this.head = this.bone(-1, '颅骨', 0, 0.41, this.origin)
    this.spine.push(this.head)
    const n = low ? 10 : 15
    for (let i = 1; i <= n; i++) {
      const z = mix(this.origin, 48.76, i / n)
      this.spine.push(this.bone(this.spine[i - 1], '脊椎' + i, 0, 0.41, z))
    }
  }

  bone(parent: number, name: string, x: number, y: number, z: number) {
    const bone = new T.Bone()
    bone.name = this.form.name + ' · ' + name
    const rest = new T.Vector3(x, y, z)
    bone.position.copy(rest)
    if (parent >= 0) {
      this.bones[parent].add(bone)
      bone.position.sub(this.rest[parent])
    }
    this.rest.push(rest)
    this.bones.push(bone)
    return this.bones.length - 1
  }

  along(z: number): Link {
    if (z <= this.origin) return this.head
    const max = this.spine.length - 1
    const f = clamp((z - this.origin) / (48.76 - this.origin)) * max
    const i = Math.min(max - 1, Math.floor(f))
    return [this.spine[i], this.spine[i + 1], f - i]
  }
  nearest(z: number) {
    const link = this.along(z)
    return typeof link === 'number' ? link : link[link[2] > 0.5 ? 1 : 0]
  }
  attach(index: number, p: T.Object3D, x: number, y: number, z: number) {
    p.position.set(x, y, z).sub(this.rest[index])
    this.bones[index].add(p)
  }

  finish() {
    // 鱼身和半透明鳍膜使用同一副骨架，动作无需在每帧重算网格。
    const hard = this.body.make(),
      thin = this.fins.make()
    const frame = new T.Group()
    frame.name = this.form.name + ' · 厘米骨架'
    const solid = new T.SkinnedMesh(hard, fishMaterial(this.form, false, this.night, this.pulse))
    const veil = new T.SkinnedMesh(thin, fishMaterial(this.form, true, this.night, this.pulse))
    solid.name = this.form.name + ' · 鱼体与鳍骨'
    veil.name = this.form.name + ' · 鳍膜'
    solid.add(this.bones[0])
    solid.updateMatrixWorld(true)
    const skeleton = new T.Skeleton(this.bones)
    solid.bind(skeleton)
    veil.bind(skeleton, solid.bindMatrix)
    solid.boundingSphere = new T.Sphere(new T.Vector3(), 76)
    veil.boundingSphere = new T.Sphere(new T.Vector3(), 87)
    solid.castShadow = solid.receiveShadow = true
    veil.receiveShadow = true
    frame.add(solid, veil)
    frame.scale.setScalar(0.01)
    this.root.add(frame)
    this.root.updateMatrixWorld(true)
  }

  /** 用连续切线角而非横向平移推进摆尾波。每段脊椎长度固定，急转时不会拉长尾柄。 */
  update = (dt: number, time: number, intensity: number, night: number) => {
    const f = this.beat,
      rate = this.form.motion
    const step = clamp(dt, 0, 0.122)
    // 竖直悬吊时有短促的小幅挣动。只读取根部倾角，外部位置和旋转始终交给钓鱼流程。
    const q = this.root.quaternion
    const lift = smooth(0.683, 0.933, 2 * (q.x * q.w - q.y * q.z))
    f.suspended = this.first ? lift : damp(f.suspended, lift, 9.3, step)
    const kick = Math.max(0, Math.sin(time * 3.47 + 0.61 * Math.cos(1.67 * time) + 0.69 * this.form.code)) ** 8
    f.tug = f.suspended * kick
    const exertion = clamp(intensity + f.tug * 0.328)
    f.time = time
    f.effort = this.first ? exertion : damp(f.effort, exertion, exertion > f.effort ? 12.4 : 5.7, step)
    const work = f.effort
    const rhythm = time * 0.91 + this.form.code * 1.27
    const pulse = 0.5 + 0.5 * Math.sin(rhythm * 0.89 + 0.47 * Math.cos(rhythm * 0.43))
    const dart = pulse ** 4
    const rest = 1 - 0.26 * smooth(0.28, 0.04, pulse)
    const freq = Math.min(3.88, rate[0] * rest * (1 + 0.14 * dart) + work * (1.68 + 0.37 * dart))
    if (this.first) {
      f.phase = (time * freq + 0.14 * this.form.code) * TAU
      this.breath = (time * 1.04 + this.form.code * 0.31) * TAU
      f.fan = TAU * time * rate[3] + this.form.code * 0.27
    } else {
      f.phase += step * freq * TAU
      f.fan += step * rate[3] * (1 + 0.56 * work + 0.17 * dart) * TAU
      this.breath += step * TAU * (0.87 + 0.081 * this.form.code + work * 1.04 + 0.069 * dart)
    }
    f.phase %= TAU
    f.fan %= TAU
    this.breath %= TAU
    f.vent = clamp(0.5 - 0.5 * Math.cos(this.breath) + 0.119 * f.tug)
    f.night = this.night.value = clamp(night)
    f.pulse = this.pulse.value = 0.87 + 0.13 * Math.cos(rhythm * 1.94)
    this.first = false

    const a = f.phase
    const head = this.bones[this.head]
    const turn = (0.021 + 0.064 * work) * Math.sin(a + 0.28) + 0.014 * Math.sin(rhythm * 0.76)
    const roll = (0.024 + 0.139 * work) * Math.cos(a + 0.46) + 0.039 * Math.sin(rhythm * 1.21)
    const tilt = 0.024 * Math.sin(rhythm * 0.91) + 0.056 * work * Math.sin(a * 2 - 0.48) + 0.018 * f.tug
    head.position.copy(this.rest[this.head])
    head.position.x = (0.21 + 0.53 * work) * Math.sin(a)
    head.position.y += 0.36 * Math.sin(1.63 * rhythm) + 0.34 * work * Math.cos(a * 2)
    head.rotation.set(tilt, turn, roll, 'YXZ')
    let prevYaw = 0,
      prevTilt = 0,
      prevRoll = 0
    const amplitude = rate[1] * (0.77 + 0.34 * dart) + work * (0.617 + 0.146 * dart) + 0.121 * f.tug
    for (let i = 1; i < this.spine.length; i++) {
      const u = i / (this.spine.length - 1)
      const phase = a - u * rate[2]
      const yaw = amplitude * (0.29 * u + 0.78 * u * u) * Math.sin(phase) + 0.087 * work * u * Math.cos(2.03 * rhythm)
      const pitch = (0.039 + 0.21 * work) * u * u * Math.sin(phase + 0.98)
      const bank = 0.13 * u * amplitude * Math.cos(phase - 1.42)
      const bone = this.bones[this.spine[i]]
      bone.rotation.set(pitch - prevTilt, yaw - prevYaw, bank - prevRoll, 'YXZ')
      prevYaw = yaw
      prevTilt = pitch
      prevRoll = bank
    }
    for (const action of this.actions) action(f)
  }
}
