import * as THREE from 'three'

/** 统一使用局部米制坐标，房屋正面为 +Z，船头为 -Z。 */
export type Point = [number, number, number]
export interface Block {
  x: number
  z: number
  w: number
  d: number
  from: number
  to: number
  yaw?: number
}
export interface Building {
  root: THREE.Group
  blocks: Block[]
  update?: (time: number, night: number) => void
}

export const pi = Math.PI
export const tau = pi * 2
export const add = (a: Point, b: Point): Point => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
export const sub = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
export const mul = (a: Point, s: number): Point => [a[0] * s, a[1] * s, a[2] * s]
export const mix = (a: Point, b: Point, t: number): Point => add(a, mul(sub(b, a), t))
export const cross = (a: Point, b: Point): Point => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]
export const norm = (a: Point): Point => mul(a, 1 / (Math.hypot(...a) || 1))
export const ring = (a: number, y: number, r: number, rz = r): Point => [Math.cos(a) * r, y, Math.sin(a) * rz]
export const gold = 0xffc460
export const brass = 0xb67836
export const iron = 0x394252
export const rim = 0x636f7b
export const cord = 0xf0cd91
export const dark = 0x493137
export const timber = [0x89604c, 0x9b6b4c, 0xa97756, 0x956649, 0x97644c]
export const drift = [0xae7950, 0xb97e52, 0x966347, 0xc98d5c, 0xab7250, 0xad754c]
export const stone = [0x8c8587, 0x736e75, 0xaca19a, 0x95898a, 0xb7abb0, 0x968681]

const pigments = new Map<number, THREE.Color>()
function ink(c: number) {
  let color = pigments.get(c)
  if (color == null) {
    color = new THREE.Color(c)
    pigments.set(c, color)
  }
  return color
}
const identity = new THREE.Matrix4()
const zero: Point = [0, 0, 0]

/**
 * 直接把已经变换好的面写入同一组顶点缓冲。木板、瓦、绳子和杂物共用
 * 一个材质并一次提交。只把灯火、可转动部件等从静物中独立出来。
 */
class Batch {
  positions: number[] = []
  colors: number[] = []
  geometry(detail?: Batch) {
    const join = (base: number[], tail?: number[]) => {
      const data = new Float32Array(base.length + (tail?.length ?? 0))
      data.set(base)
      if (tail) data.set(tail, base.length)
      return new THREE.BufferAttribute(data, 3)
    }
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', join(this.positions, detail?.positions))
    geometry.setAttribute('color', join(this.colors, detail?.colors))
    geometry.computeVertexNormals()
    geometry.computeBoundingSphere()
    this.positions = []
    this.colors = []
    if (detail) {
      detail.positions = []
      detail.colors = []
    }
    return geometry
  }
}

let glowTexture: THREE.DataTexture | undefined
function radialGlow() {
  if (glowTexture) return glowTexture
  const side = 64
  const bytes = new Uint8Array(side * side * 4)
  for (let y = 0; y < side; y++) {
    for (let x = 0; x < side; x++) {
      const d = (Math.hypot(x + 0.5 - side / 2, y + 0.5 - side / 2) * 2) / side
      const k = Math.max(0, 1 - d)
      bytes.set([255, 255, 255, Math.round(255 * k * k * (0.32 + k ** 5 * 0.68))], (x + y * side) * 4)
    }
  }
  glowTexture = new THREE.DataTexture(bytes, side, side)
  glowTexture.magFilter = THREE.LinearFilter
  glowTexture.minFilter = THREE.LinearFilter
  glowTexture.needsUpdate = true
  return glowTexture
}

export class Workshop {
  readonly root = new THREE.Group()
  readonly blocks: Block[] = []
  private readonly solid = new Batch()
  private readonly ornaments = new Batch()
  private readonly close = new THREE.Group()
  private readonly luminous = new Batch()
  private readonly contacts = new Batch()
  private batch = this.solid
  private transform = identity
  private gain = 1
  private readonly animations: NonNullable<Building['update']>[] = []
  private seed: number

  constructor(name: string, seed: number) {
    this.root.name = name
    this.seed = seed
  }

  /** 各模型随机种子独立，重载存档后板材、绳结与瓦片仍在原处。 */
  random = () => {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0
    return this.seed / 4294967296
  }
  rand = (a: number, b: number) => a + this.random() * (b - a)
  pick = <T>(a: readonly T[]): T => a[Math.floor(this.random() * a.length)]

  block(x: number, z: number, w: number, d: number, from: number, to: number, yaw = 0) {
    this.blocks.push({ x, z, w, d, from, to, yaw })
  }

  /** 给定偏航、俯仰、横滚与等比缩放，内部所有几何都按该局部系建造。 */
  at(position: Point, yaw: number, fn: () => void, pitch = 0, roll = 0, scale = 1) {
    const prev = this.transform
    const frame = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(pitch, yaw, roll, 'YXZ'))
    frame.setPosition(...position)
    if (scale !== 1) frame.scale(new THREE.Vector3(scale, scale, scale))
    this.transform = frame.premultiply(prev)
    fn()
    this.transform = prev
  }

  shade(factor: number, fn: () => void) {
    const prev = this.gain
    this.gain *= factor
    fn()
    this.gain = prev
  }

  lit(fn: () => void) {
    const prev = this.batch
    this.batch = this.luminous
    fn()
    this.batch = prev
  }

  /** 细小装饰放在顶点缓冲的尾部。碰撞始终独立保留，不随视觉层级切换。 */
  detail(fn: () => void) {
    const prev = this.batch
    this.batch = this.ornaments
    fn()
    this.batch = prev
  }

  private emit([x, y, z]: Point, c: THREE.Color, gain: number) {
    const e = this.transform.elements
    this.batch.positions.push(
      e[0] * x + e[4] * y + e[8] * z + e[12],
      e[1] * x + e[5] * y + e[9] * z + e[13],
      e[2] * x + e[6] * y + e[10] * z + e[14]
    )
    this.batch.colors.push(c.r * gain, c.g * gain, c.b * gain)
  }

  tri(a: Point, b: Point, c: Point, color: number, l = 1, m = l, n = l) {
    const p = ink(color)
    this.emit(a, p, l * this.gain)
    this.emit(b, p, m * this.gain)
    this.emit(c, p, n * this.gain)
  }

  quad(a: Point, b: Point, c: Point, d: Point, color: number, low = 1, high = low) {
    this.tri(a, b, d, color, low, low, high)
    this.tri(d, b, c, color, high, low, high)
  }

  /** 方木可留刨削倒角。底端轻压暗，保证近景有手绘体积。 */
  box([x, y, z]: Point, [w, h, d]: Point, color: number, bevel = 0, low = 0.91) {
    const a = w / 2,
      b = h / 2,
      c = d / 2
    const k = Math.min(bevel, a * 0.8, b * 0.8, c * 0.8)
    if (k > 0) {
      const rim = (y1: number, inset: number): Point[] => {
        const i = a - inset,
          j = c - inset,
          cut = k - inset * 0.56
        return [
          [x - i + cut, y1, z - j],
          [x + i - cut, y1, z - j],
          [x + i, y1, z - j + cut],
          [x + i, y1, z + j - cut],
          [x + i - cut, y1, z + j],
          [x - i + cut, y1, z + j],
          [x - i, y1, z + j - cut],
          [x - i, y1, z - j + cut],
        ]
      }
      const top = rim(y + b, k)
      const upper = rim(y + b - k, 0)
      const lower = rim(y - b, 0)
      this.band(lower, upper, color, low, 1)
      this.band(upper, top, color, 1.15)
      this.cap(top, color, 1)
      this.cap(lower.reverse(), color, 0.75)
      return
    }
    const a0: Point = [x - a, y - b, z - c],
      a1: Point = [x + a, y - b, z - c]
    const b0: Point = [x - a, y - b, z + c],
      b1: Point = [x + a, y - b, z + c]
    const c0: Point = [x - a, y + b, z - c],
      c1: Point = [x + a, y + b, z - c]
    const d0: Point = [x - a, y + b, z + c],
      d1: Point = [x + a, y + b, z + c]
    this.quad(b0, b1, d1, d0, color, low, 1)
    this.quad(a1, a0, c0, c1, color, low, 1)
    this.quad(b1, a1, c1, d1, color, low, 1)
    this.quad(a0, b0, d0, c0, color, low, 1)
    this.quad(c0, d0, d1, c1, color)
    this.quad(a0, a1, b1, b0, color, 0.78)
  }

  cap(points: Point[], color: number, gain = 1) {
    for (let i = 2; i < points.length; i++) this.tri(points[0], points[i], points[i - 1], color, gain)
  }

  band(bottom: Point[], top: Point[], color: number, low = 1, high = low) {
    for (let i = 0; i < bottom.length; i++) {
      const j = (i + 1) % bottom.length
      this.quad(bottom[j], bottom[i], top[i], top[j], color, low, high)
    }
  }

  /** 以 Y 轴车削多边形体。剖面每组为相对高度、半径，可按截面配色。 */
  lathe(
    at: Point,
    profile: [number, number][],
    color: number | number[],
    n = 10,
    angle = 0,
    close = true,
    zRatio = 1
  ) {
    let last: Point[] | undefined
    const tone = (i: number) => (Array.isArray(color) ? color[Math.min(Math.max(i, 0), color.length - 1)] : color)
    for (let k = 0; k < profile.length; k++) {
      const [y, r] = profile[k]
      const pts = Array.from({ length: n }, (_, i) => add(at, ring((tau * i) / n + angle, y, r, r * zRatio)))
      if (last) this.band(last, pts, tone(k - 1), 0.83, 1)
      else if (close) this.cap([...pts].reverse(), tone(0), 0.79)
      last = pts
    }
    if (close && last) this.cap(last, tone(profile.length - 2))
  }

  rod(a: Point, b: Point, r: number, color: number, n = 6, endR = r, caps = true) {
    const axis = norm(sub(b, a))
    const u = norm(cross(axis, Math.abs(axis[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0]))
    const v = cross(u, axis)
    const start: Point[] = [],
      end: Point[] = []
    for (let i = 0; i < n; i++) {
      const t = (tau * i) / n
      const d = add(mul(u, Math.cos(t)), mul(v, Math.sin(t)))
      start.push(add(a, mul(d, r)))
      end.push(add(b, mul(d, endR)))
    }
    this.band(start, end, color, 0.87, 1)
    if (caps) {
      this.cap(start.reverse(), color, 0.86)
      this.cap(end, color)
    }
  }

  /** 沿给定线段布置方梁，长边在局部 X 轴。 */
  beam(a: Point, b: Point, h: number, depth: number, color: number, bevel = 0) {
    const [x, y, z] = sub(b, a)
    this.at(
      mix(a, b, 0.5),
      Math.atan2(-z, x),
      () => {
        this.box(zero, [Math.hypot(x, y, z), h, depth], color, bevel)
      },
      0,
      Math.atan2(y, Math.hypot(x, z))
    )
  }

  /** 绳、环、软管沿相邻点的平均方向平滑转折，段间不留缝。 */
  rope(points: Point[], r: number, color: number, n = 5, closed = false) {
    const count = points.length
    if (count < 2) return
    let u: Point | undefined
    let last: Point[] | undefined
    let start: Point[] | undefined
    for (let i = 0; i < count; i++) {
      const a = points[closed ? (i + count - 1) % count : Math.max(0, i - 1)]
      const b = points[closed ? (i + 1) % count : Math.min(count - 1, i + 1)]
      const axis = norm(sub(b, a))
      if (u == null || Math.abs(axis[0] * u[0] + axis[1] * u[1] + axis[2] * u[2]) > 0.97) {
        u = norm(cross(axis, Math.abs(axis[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0]))
      }
      const v = norm(cross(u, axis))
      u = cross(axis, v)
      const pts: Point[] = []
      for (let j = 0; j < n; j++) {
        const t = (tau * j) / n
        pts.push(add(points[i], add(mul(u, r * Math.cos(t)), mul(v, r * Math.sin(t)))))
      }
      if (last) this.band(last, pts, color)
      else start = pts
      last = pts
    }
    if (closed && last && start) this.band(last, start, color)
  }

  arc(a: Point, b: Point, drop: number, r: number, color: number, count = 7, n = 5) {
    this.rope(
      Array.from({ length: count + 1 }, (_, i) => {
        const t = i / count
        return add(mix(a, b, t), [0, -4 * t * (1 - t) * drop, 0])
      }),
      r,
      color,
      n
    )
  }

  loop(p: Point, radius: number, r: number, color: number, count = 12, n = 5, zRatio = 1) {
    this.rope(
      Array.from({ length: count }, (_, i) => add(p, ring((tau * i) / count, 0, radius, radius * zRatio))),
      r,
      color,
      n,
      true
    )
  }

  animate(fn: NonNullable<Building['update']>) {
    this.animations.push(fn)
  }

  /** 书页和木牌有单独的贴图，使用与主体相同的局部坐标系。 */
  mount(mesh: THREE.Mesh) {
    mesh.applyMatrix4(this.transform)
    this.close.add(mesh)
  }

  /** 只有道具本身使用独立批次。轮回时由存档决定是否重新显示。 */
  conditional(key: 'berriesTaken' | 'boardTaken' | 'repaired', name: string, draw: () => void) {
    const old = this.batch
    this.batch = new Batch()
    draw()
    const material =
      key === 'repaired'
        ? new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, vertexColors: true })
        : new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, vertexColors: true })
    const mesh = new THREE.Mesh(this.batch.geometry(), material)
    this.batch = old
    mesh.name = name
    mesh.castShadow = mesh.receiveShadow = key !== 'repaired'
    this.close.add(mesh)
    this.root.userData[key] = false
    this.animate(() => {
      mesh.visible = (key === 'repaired') === Boolean(this.root.userData[key])
    })
  }

  /** 贴地虚影独立于平行光。室内没有点光阴影时，仍能看清桌腿与地面的关系。 */
  contact(center: Point, rx: number, rz: number, opacity: number, sides = 12) {
    const shadow = this.contacts
    const vertex = (i: number, r: number, alpha: number) => {
      const local = add(center, ring((tau * i) / sides, 0, rx * r, rz * r))
      const v = new THREE.Vector3(...local).applyMatrix4(this.transform)
      shadow.positions.push(v.x, v.y, v.z)
      shadow.colors.push(1, 1, 1, alpha * opacity)
    }
    for (let i = 0; i < sides; i++) {
      vertex(i, 0, 1)
      vertex(i + 1, 0.61, 0.61)
      vertex(i, 0.61, 0.61)
      vertex(i, 0.61, 0.61)
      vertex(i + 1, 0.61, 0.61)
      vertex(i, 1, 0)
      vertex(i, 1, 0)
      vertex(i + 1, 0.61, 0.61)
      vertex(i + 1, 1, 0)
    }
  }

  /** 仅更新篝火和布帛这类小片活动几何。形变以原始坐标为基准，长时间运行也不漂移。 */
  moving(
    name: string,
    draw: () => void,
    move: (time: number, original: Float32Array, output: Float32Array) => void,
    luminous = false
  ) {
    const old = this.batch
    const frame = this.transform
    this.transform = identity
    this.batch = new Batch()
    draw()
    const geometry = this.batch.geometry()
    this.batch = old
    this.transform = frame
    const material = luminous
      ? new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })
      : new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })
    const mesh = new THREE.Mesh(geometry, material)
    mesh.name = name
    mesh.applyMatrix4(frame)
    mesh.castShadow = mesh.receiveShadow = !luminous
    const nearOnly = old === this.ornaments
    if (nearOnly) this.close.add(mesh)
    else this.root.add(mesh)
    const pos = geometry.getAttribute('position') as THREE.BufferAttribute
    pos.setUsage(THREE.DynamicDrawUsage)
    const data = pos.array as Float32Array
    const initial = data.slice()
    if (geometry.boundingSphere) geometry.boundingSphere.radius += 0.35
    let prev = -10
    this.animate((t) => {
      if ((nearOnly && !this.close.visible) || Math.abs(t - prev) < 1 / 32) return
      prev = t
      move(t, initial, data)
      pos.needsUpdate = true
      if (!luminous) geometry.computeVertexNormals()
    })
  }

  /** 仅用局部加色晕光，不额外引入逐像素动态光源。 */
  glow(at: Point, color: number, radius: number, strength = 1) {
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: radialGlow(),
        color,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        transparent: true,
        toneMapped: false,
      })
    )
    sprite.position.set(...at).applyMatrix4(this.transform)
    sprite.scale.setScalar(radius * this.transform.getMaxScaleOnAxis())
    sprite.name = '灯晕'
    if (this.batch === this.ornaments) this.close.add(sprite)
    else this.root.add(sprite)
    const phase = this.rand(0, tau)
    this.animate((t, night) => {
      sprite.material.opacity =
        strength * (0.18 + 0.82 * night) * (0.9 + 0.06 * Math.sin(4.7 * t + phase) + 0.04 * Math.sin(11 * t))
    })
    return sprite
  }

  finish(detailDistance = 36): Building {
    const count = this.solid.positions.length / 3
    const geometry = this.solid.geometry(this.ornaments)
    const mesh = new THREE.Mesh(
      geometry,
      new THREE.MeshLambertMaterial({
        side: THREE.DoubleSide,
        vertexColors: true,
      })
    )
    mesh.name = this.root.name + '·构件'
    mesh.castShadow = mesh.receiveShadow = true
    if (this.contacts.positions.length) {
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute(this.contacts.positions, 3))
      g.setAttribute('color', new THREE.Float32BufferAttribute(this.contacts.colors, 4))
      const mat = new THREE.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        color: 0x271625,
      })
      const shade = new THREE.Mesh(g, mat)
      shade.name = this.root.name + '·贴地虚影'
      this.close.add(shade)
      this.contacts.positions = []
      this.contacts.colors = []
    }
    if (this.luminous.positions.length) {
      const material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, vertexColors: true })
      const lit = new THREE.Mesh(this.luminous.geometry(), material)
      lit.name = this.root.name + '·灯芯'
      this.root.add(lit)
      this.animate((t, night) => material.color.setScalar(1 - night * (0.1 + 0.07 * Math.sin(t * 3.2))))
    }
    if (count < geometry.getAttribute('position').count) {
      // 两个视距层共用顶点与材质。远处只绘前段主体，避免为远景复制一套网格。
      const farGeometry = new THREE.BufferGeometry()
      for (const [name, attr] of Object.entries(geometry.attributes)) farGeometry.setAttribute(name, attr)
      farGeometry.boundingSphere = geometry.boundingSphere
      farGeometry.setDrawRange(0, count)
      const distant = new THREE.Mesh(farGeometry, mesh.material)
      distant.name = this.root.name + '·远景'
      distant.castShadow = distant.receiveShadow = true
      distant.visible = false
      this.close.add(mesh)
      const levels = new THREE.LOD()
      levels.addLevel(this.close, 0)
      levels.addLevel(distant, detailDistance, 0.106)
      this.root.add(levels)
    } else {
      this.root.add(mesh)
      if (this.close.children.length) this.root.add(this.close)
    }
    const result: Building = { root: this.root, blocks: this.blocks }
    if (this.animations.length > 0) {
      result.update = (time, night) => {
        for (const fn of this.animations) fn(time, night)
      }
      result.update(0, 0)
    }
    return result
  }
}
