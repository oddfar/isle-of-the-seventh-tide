import * as THREE from 'three'

/** 植物只在载入时造型。粗细、叶片排列等全部由给定种子决定，回溯后位置不变。 */
export function random(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (1664525 * s + 1013904223) >>> 0
    return s / 4294967296
  }
}

export type Rng = () => number
export type V = THREE.Vector3
export type Tint = THREE.Color
export type Point = [number, number, number]
export type Joint = [number, number, number, number]
export const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
export const tau = Math.PI * 2
export const rgb = (color: number) => new THREE.Color(color)
export const gain = (color: Tint, n: number) => color.clone().multiplyScalar(n)
export const mix = (a: Tint, b: Tint, t: number) => a.clone().lerp(b, t)
export const ring = (a: number, r = 1, h = 0) => v(Math.cos(a) * r, h, Math.sin(a) * r)
export const offset = (p: V, a: number, r: number, h: number) => p.clone().add(ring(a, r, h))
export const pt = (p: Joint | Point) => v(p[0], p[1], p[2])

type Tints = Tint | [Tint, Tint, Tint]
type Weight = number | [number, number, number]
export type BarkFace = (a: V, b: V, c: V, d: V, color: Tint, section: number) => void
const polyhedron = new THREE.IcosahedronGeometry(1, 0).attributes.position

/** 无贴图的低模绘制器。法线按切面保留，顶点颜色负责亮部过渡、根部遮蔽和花瓣渐变。 */
export class Garden {
  private positions: number[] = []
  private normals: number[] = []
  private colors: number[] = []
  private breeze: number[] = []
  private bundles: number[] = []
  private center?: V
  private radius = 0
  private readonly uv = v()
  private readonly normal = v()

  /** 同枝的叶片共享遮挡包围球。进入追尾镜头时整簇退隐，避免在树冠上挖圆洞。 */
  bundle(center?: V, radius = 0) {
    this.center = center
    this.radius = radius
  }

  tri(a: V, b: V, c: V, tint: Tints, wind: Weight = 0, bias = 0, glow = 0) {
    const n = this.normal.subVectors(b, a).cross(this.uv.subVectors(c, a)).normalize()
    if (bias > 0) {
      // 细叶呈半透感，正反面共享略朝天的法线，避免背光处变黑。
      if (n.y < 0) n.negate()
      n.y += bias
      n.normalize()
    }
    this.positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z)
    this.normals.push(n.x, n.y, n.z, n.x, n.y, n.z, n.x, n.y, n.z)
    if (Array.isArray(tint)) {
      for (const t of tint) this.colors.push(t.r, t.g, t.b)
    } else {
      this.colors.push(tint.r, tint.g, tint.b, tint.r, tint.g, tint.b, tint.r, tint.g, tint.b)
    }
    const center = this.center
    if (center) {
      for (let i = 0; i < 3; ++i) this.bundles.push(center.x, center.y, center.z, this.radius)
    } else {
      this.bundles.push(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0)
    }
    if (Array.isArray(wind)) this.breeze.push(wind[0], glow, wind[1], glow, wind[2], glow)
    else this.breeze.push(wind, glow, wind, glow, wind, glow)
  }

  strip(a: V, b: V, c: V, d: V, base: Tint, end: Tint = base, sway = 0, far = sway, bias = 0, glow = 0) {
    this.tri(a, b, d, [base, base, end], [sway, sway, far], bias, glow)
    this.tri(b, c, d, [base, end, end], [sway, far, far], bias, glow)
  }

  /** 用平行移动的截面沿生长方向拉出粗细变化的枝干，保持纹理方向连续。 */
  bough(joints: Joint[], base: Tint, sides: number, rnd: Rng, rough = 0.1, sway = 0, onFace?: BarkFace) {
    const axis = v(),
      side = v(),
      perp = v()
    const colors = Array.from({ length: sides }, () => gain(base, 1 + (rnd() - 0.5) * rough * 4))
    const ribs = Array.from({ length: sides }, () => 1 + (rnd() - 0.5) * rough * 1.6)
    let prev: V[] = []
    let prevShade = 1,
      prevWeight = 0
    for (let k = 0; k < joints.length; ++k) {
      const t = k / (joints.length - 1)
      const joint = joints[k],
        radius = joint[3]
      const start = pt(joints[Math.max(0, k - 1)])
      const end = pt(joints[Math.min(k + 1, joints.length - 1)])
      const center = pt(joint)
      axis.subVectors(end, start).normalize()
      if (k === 0 || Math.abs(axis.dot(side)) > 0.99) side.copy(Math.abs(axis.y) > 0.9 ? v(1, 0, 0) : v(0, 1, 0))
      perp.crossVectors(axis, side).normalize()
      side.crossVectors(perp, axis).normalize()
      const current: V[] = []
      const shade = Math.min(1, 0.52 + Math.max(0, center.y) * 0.63) * (1 + rough * (rnd() - 0.5))
      const weight = t * t * sway
      for (let i = 0; i < sides; ++i) {
        const a = (i * tau) / sides + rough * k * 0.59
        const r = ribs[i] * radius * (1 + rough * (rnd() - 0.5))
        current.push(
          center
            .clone()
            .addScaledVector(side, Math.cos(a) * r)
            .addScaledVector(perp, Math.sin(a) * r)
        )
      }
      if (prev.length) {
        for (let i = 0; i < sides; ++i) {
          const j = (i + 1) % sides
          this.strip(
            prev[i],
            prev[j],
            current[j],
            current[i],
            gain(colors[i], prevShade),
            gain(colors[i], shade),
            prevWeight,
            weight
          )
          onFace?.(prev[i], prev[j], current[j], current[i], gain(colors[i], (prevShade + shade) * 0.5), k)
        }
      }
      if (k === joints.length - 1 && radius > 0.012) {
        for (let i = 1; i < sides - 1; ++i) this.tri(current[0], current[i], current[i + 1], gain(base, 1.25), weight)
      }
      prev = current
      prevShade = shade
      prevWeight = weight
    }
  }

  /** 一枚偏斜的二十面体。上下两种颜色让整簇叶冠读成同一个体积。 */
  crown(
    center: V,
    r: Point,
    shade: Tint,
    light: Tint,
    rnd: Rng,
    sway = 0,
    rough = 0.16,
    glow = 0,
    layer?: { onFace?: (a: V, b: V, c: V) => void; visible: boolean }
  ) {
    const group = !this.center && sway > 0
    if (group) this.bundle(center, Math.max(...r) * 1.07)
    const a = tau * rnd(),
      co = Math.cos(a),
      si = Math.sin(a)
    const lean = (rnd() - 0.5) * 0.62,
      wobble = rnd() * tau
    const verts = [v(), v(), v()]
    const shades: [Tint, Tint, Tint] = [shade.clone(), shade.clone(), shade.clone()]
    const wind: [number, number, number] = [0, 0, 0]
    for (let i = 0; i < polyhedron.count; i += 3) {
      const intensity = 1 + (rnd() - 0.5) * rough * 1.37
      for (let j = 0; j < 3; ++j) {
        const ix = polyhedron.getX(i + j),
          iy = polyhedron.getY(i + j),
          iz = polyhedron.getZ(i + j)
        const m = 1 + rough * Math.sin(wobble + ix * 9.1 + iy * 10.37 + iz * 4.12)
        const x = ix * co + iz * si + lean * iy,
          z = iz * co - ix * si
        const y = iy - lean * ix * 0.65
        verts[j].set(x * r[0] * m, y * r[1] * m, z * r[2] * m).add(center)
        const t = THREE.MathUtils.smoothstep(y, -0.75, 0.9)
        shades[j].copy(shade).lerp(light, t).multiplyScalar(intensity)
        wind[j] = sway * (0.82 + y * 0.35)
      }
      if (layer?.visible !== false) this.tri(verts[0], verts[1], verts[2], shades, wind, 0, glow)
      layer?.onFace?.(verts[0], verts[1], verts[2])
    }
    if (group) this.bundle()
  }

  /** 具折面和叶脉的披针形叶。叶长由起止点控制，弓高允许负值。 */
  leaf(base: V, tip: V, width: V, arch: number, shade: Tint, light: Tint, wind0: number, wind1: number) {
    const center = base.clone().lerp(tip, 0.46)
    center.y += arch
    const left = center.clone().add(width),
      right = center.clone().sub(width)
    const mid = center.clone()
    mid.y += width.length() * 0.34
    const half = mix(shade, light, 0.68),
      vein = gain(half, 1.14),
      dim = gain(half, 0.75)
    const w = (wind0 + wind1) / 2
    this.tri(base, mid, left, [shade, vein, dim], [wind0, w, w], 0.32)
    this.tri(base, right, mid, [shade, half, vein], [wind0, w, w], 0.32)
    this.tri(tip, left, mid, [light, dim, vein], [wind1, w, w], 0.32)
    this.tri(tip, mid, right, [light, vein, half], [wind1, w, w], 0.32)
  }

  geometry() {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.normals, 3))
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3))
    g.setAttribute('breeze', new THREE.Float32BufferAttribute(this.breeze, 2))
    g.setAttribute('bundle', new THREE.Float32BufferAttribute(this.bundles, 4))
    g.computeBoundingSphere()
    return g
  }
}
