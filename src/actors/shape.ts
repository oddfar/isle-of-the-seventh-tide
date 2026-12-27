import {
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshLambertMaterial,
  Vector3,
  DoubleSide,
  Object3D,
  Material,
  DynamicDrawUsage,
} from 'three'

/** 角色内部以厘米建模，只有根节点做一次单位转换。 */
export type XYZ = [number, number, number]
export type Pigment = number | Color
export type Section = [高度: number, 半宽: number, 半深: number, 中心横向?: number, 中心纵向?: number, 明度?: number]
export type Strand = [x: number, y: number, z: number, 宽: number, 厚?: number, 明度?: number]
export const tau = Math.PI * 2
export const clamp = (x: number, min = 0, max = 1) => Math.min(max, Math.max(min, x))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const smooth = (x: number) => ((x = clamp(x)), x * x * (3 - 2 * x))
const colors = new Map<number, Color>()
export function pigment(c: Pigment) {
  if (typeof c !== 'number') return c
  if (!colors.has(c)) colors.set(c, new Color(c))
  return colors.get(c)!
}

export const cloth = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide })
export const front = new MeshLambertMaterial({ vertexColors: true })

export function joint(parent: Object3D, name: string, x = 0, y = 0, z = 0) {
  const part = new Group()
  part.name = name
  part.position.set(x, y, z)
  parent.add(part)
  return part
}

/** 横截面与曲线控制点共用三次插值，端点延用前后弦线。 */
export function cubic(points: number[][], t: number, col: number, fallback = 0) {
  const q = clamp(t) * (points.length - 1)
  const i = Math.min(points.length - 2, Math.floor(q)),
    f = q - i
  const p1 = points[i][col] ?? fallback,
    p2 = points[i + 1][col] ?? fallback
  const p0 = i > 0 ? (points[i - 1][col] ?? fallback) : 2 * p1 - p2
  const p3 = i + 2 < points.length ? (points[i + 2][col] ?? fallback) : 2 * p2 - p1
  return p1 + 0.5 * f * (p2 - p0 + f * (2 * p0 - 5 * p1 + 4 * p2 - p3 + f * (3 * (p1 - p2) + p3 - p0)))
}

/** 每个骨段只生成一份带顶点色的网格，局部装饰与主体共享绘制调用。 */
export class Sculpt {
  xyz: number[] = []
  rgb: number[] = []
  indices: number[] = []
  get count() {
    return this.xyz.length / 3
  }

  v(x: number, y: number, z: number, color: Pigment, b = 1) {
    const c = pigment(color)
    this.xyz.push(x, y, z)
    this.rgb.push(c.r * b, c.g * b, c.b * b)
    return this.count - 1
  }

  face(a: number, b: number, c: number, reverse = false) {
    if (reverse) this.indices.push(a, c, b)
    else this.indices.push(a, b, c)
  }

  grid(w: number, h: number, fn: (s: number, t: number, i: number, j: number) => void, loop = true, reverse = false) {
    const idx = this.count
    const cols = loop ? w : w + 1
    for (let j = 0; j <= h; j++) {
      for (let i = 0; i < cols; i++) fn(i / w, j / h, i, j)
    }
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        const a = idx + j * cols + i
        const b = idx + j * cols + ((i + 1) % cols)
        this.face(a, b, a + cols, reverse)
        this.face(b, b + cols, a + cols, reverse)
      }
    }
    return this
  }

  /** 从下到上放样椭圆断面。零角朝角色后背，半圈朝正脸。 */
  loft(c: Pigment, sections: Section[], n = 16, refine = 1, shape?: (a: number, t: number, p: Vector3) => number) {
    const p = new Vector3()
    const points = sections as number[][]
    this.grid(n, (sections.length - 1) * refine, (s, t) => {
      const a = s * tau
      const rx = Math.max(0.002, cubic(points, t, 1))
      const rz = Math.max(0.002, cubic(points, t, 2))
      p.set(cubic(points, t, 3) + Math.sin(a) * rx, cubic(points, t, 0), cubic(points, t, 4) + Math.cos(a) * rz)
      const light = (shape ? shape(a, t, p) : 1) * cubic(points, t, 5, 1)
      this.v(p.x, p.y, p.z, c, light)
    })
    return this
  }

  oval(
    c: Pigment,
    x: number,
    y: number,
    z: number,
    rx: number,
    ry: number,
    rz: number,
    n = 10,
    m = 6,
    rot = 0,
    b = 1
  ) {
    const cr = Math.cos(rot),
      sr = Math.sin(rot)
    this.grid(n, m, (s, t) => {
      const a = s * tau,
        e = (t - 0.5) * Math.PI
      const u = Math.sin(a) * Math.cos(e) * rx,
        v = Math.sin(e) * ry
      this.v(x + u * cr - v * sr, y + u * sr + v * cr, z + Math.cos(a) * Math.cos(e) * rz, c, b * (0.88 + 0.2 * t))
    })
    return this
  }

  /** 沿空间曲线扫掠不等宽椭圆，平行移动标架避免弯曲的发束自己翻转。 */
  stroke(
    c: Pigment,
    rows: Strand[],
    widthAxis: XYZ = [1, 0, 0],
    n = 8,
    refine = 2,
    shade?: (a: number, t: number) => number
  ) {
    const points = rows as number[][]
    const steps = (rows.length - 1) * refine
    const tangent = new Vector3(),
      wide = new Vector3(...widthAxis),
      thick = new Vector3(),
      center = new Vector3()
    let w = 0,
      d = 0,
      br = 1
    this.grid(n, steps, (s, t, i) => {
      if (!i) {
        const before = t - 0.002,
          after = t + 0.002
        tangent
          .set(
            cubic(points, after, 0) - cubic(points, before, 0),
            cubic(points, after, 1) - cubic(points, before, 1),
            cubic(points, after, 2) - cubic(points, before, 2)
          )
          .normalize()
        if (Math.abs(tangent.dot(wide)) > 0.998) {
          if (Math.abs(tangent.y) > 0.9) wide.set(0, 0, 1)
          else wide.set(0, 1, 0)
        }
        thick.crossVectors(tangent, wide).normalize()
        wide.crossVectors(thick, tangent).normalize()
        center.set(cubic(points, t, 0), cubic(points, t, 1), cubic(points, t, 2))
        w = Math.max(0.002, cubic(points, t, 3))
        d = Math.max(0.002, cubic(points, t, 4, w))
        br = cubic(points, t, 5, 1)
      }
      const a = s * tau,
        u = w * Math.cos(a),
        v = d * Math.sin(a)
      this.v(
        center.x + u * wide.x + v * thick.x,
        center.y + u * wide.y + v * thick.y,
        center.z + u * wide.z + v * thick.z,
        c,
        br * (shade ? shade(a, t) : 1)
      )
    })
    return this
  }

  line(c: Pigment, width: number, points: XYZ[], n = 6, refine = 1) {
    return this.stroke(
      c,
      points.map(([x, y, z]) => [x, y, z, width]),
      [1, 0, 0],
      n,
      refine
    )
  }

  /** 在厚布带、皮带等需要方截面的位置采用超椭圆倒角。 */
  box(c: Pigment, x: number, y: number, z: number, rx: number, ry: number, rz: number, r = 0.3, n = 16) {
    const inset = Math.min(rx * 0.65, ry * 0.65, rz * 0.65, r)
    const profile: Section[] = [
      [-ry, 0, 0],
      [-ry, rx - inset, rz - inset],
      [-ry + inset, rx, rz],
      [ry - inset, rx, rz],
      [ry, rx - inset, rz - inset],
      [ry, 0, 0],
    ]
    const superE = (a: number) => Math.sign(a) * Math.pow(Math.abs(a), 0.28)
    this.grid(n, profile.length - 1, (s, t, _i, j) => {
      const [v, w, d] = profile[j]
      this.v(x + superE(Math.sin(s * tau)) * w, y + v, z + superE(Math.cos(s * tau)) * d, c, 0.76 + t * 0.3)
    })
    return this
  }

  /** 变换已生成的一段顶点，用于左右配对的局部造型。 */
  transform(first: number, fn: (p: Vector3) => void) {
    const p = new Vector3()
    for (let i = first * 3; i < this.xyz.length; i += 3) {
      p.fromArray(this.xyz, i)
      fn(p)
      p.toArray(this.xyz, i)
    }
    return this
  }

  geometry() {
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(this.xyz, 3))
    g.setAttribute('color', new Float32BufferAttribute(this.rgb, 3))
    g.setIndex(this.indices)
    g.computeVertexNormals()
    return g
  }

  finish(parent: Object3D, name: string, material: Material = front) {
    const body = new Mesh(this.geometry(), material)
    body.castShadow = true
    body.receiveShadow = true
    body.name = name
    parent.add(body)
    return body
  }
}

/** 动态部分仅改动位置缓冲区，顶点拓扑、着色分组和包围球稳定。 */
export function clothBuffer(mesh: Mesh, padding = 12) {
  const g = mesh.geometry
  const positions = g.getAttribute('position') as Float32BufferAttribute
  positions.setUsage(DynamicDrawUsage)
  const rest = new Float32Array(positions.array)
  g.computeBoundingSphere()
  g.boundingSphere!.radius += padding
  return { positions, rest, live: positions.array as Float32Array }
}

/**
 * 布料每帧变形时重算法线。预先记录动态三角形的数组偏移，静态配饰保留原来的法线。
 * 靠近镜头的披肩会接收发带阴影，法线必须跟随起伏，否则斜光下会出现条纹。
 */
export function fabricNormals(mesh: Mesh, vertexCount?: number) {
  const geo = mesh.geometry
  const p = geo.getAttribute('position').array,
    normals = geo.getAttribute('normal') as Float32BufferAttribute
  normals.setUsage(DynamicDrawUsage)
  const n = normals.array
  const count = 3 * (vertexCount ?? normals.count)
  const indices = geo.index!.array
  const triangles: number[] = []
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i] * 3,
      b = indices[i + 1] * 3,
      c = indices[i + 2] * 3
    if (a < count && b < count && c < count) triangles.push(a, b, c)
  }
  const offsets = new Uint32Array(triangles)
  return () => {
    n.fill(0, 0, count)
    for (let i = 0; i < offsets.length; i += 3) {
      const a = offsets[i],
        b = offsets[i + 1],
        c = offsets[i + 2]
      const x = p[b] - p[a],
        y = p[b + 1] - p[a + 1],
        z = p[b + 2] - p[a + 2]
      const u = p[c] - p[a],
        v = p[c + 1] - p[a + 1],
        w = p[c + 2] - p[a + 2]
      const nx = y * w - z * v,
        ny = z * u - x * w,
        nz = x * v - y * u
      n[a] += nx
      n[a + 1] += ny
      n[a + 2] += nz
      n[b] += nx
      n[b + 1] += ny
      n[b + 2] += nz
      n[c] += nx
      n[c + 1] += ny
      n[c + 2] += nz
    }
    for (let i = 0; i < count; i += 3) {
      const x = n[i],
        y = n[i + 1],
        z = n[i + 2]
      const d = 1 / Math.sqrt(x * x + y * y + z * z + 1e-22)
      n[i] = x * d
      n[i + 1] = y * d
      n[i + 2] = z * d
    }
    normals.needsUpdate = true
  }
}
