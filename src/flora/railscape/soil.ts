import * as T from 'three'
import type { Point } from '../../buildings/workshop'
import { rng } from '../../engine/math'
import { land, minX, maxX, minZ, maxZ } from './terrain'

const candidates = [0, -1, 1]
function interpolate(p: Float32Array, x: number, z: number, i: number, j: number, k: number) {
  const ux = p[j] - p[i],
    uz = p[j + 2] - p[i + 2]
  const vx = p[k] - p[i],
    vz = p[k + 2] - p[i + 2]
  const qx = x - p[i],
    qz = z - p[i + 2]
  const area = ux * vz - uz * vx
  if (Math.abs(area) < 1e-8) return
  const u = (qx * vz - qz * vx) / area
  if (u < -0.00001 || u > 1.00001) return
  const v = (qz * ux - qx * uz) / area
  if (v < -0.00001 || u + v > 1.00001) return
  return p[i + 1] + (p[j + 1] - p[i + 1]) * u + (p[k + 1] - p[i + 1]) * v
}

/** 真正种植在三角坡面上。建造期保留稀疏行列索引，出发后释放。 */
export class RideSoil {
  readonly material: T.MeshLambertMaterial
  private points?: Float32Array
  private bands: number[] = []
  private from = 0
  private step = 1
  private columns = 0
  private readonly values: Uint8Array
  private readonly width: number
  private readonly height: number
  private readonly sx: number
  private readonly sz: number
  constructor(low: boolean) {
    this.width = low ? 1024 : 2048
    this.height = low ? 256 : 512
    this.sx = this.width / (maxX - minX)
    this.sz = this.height / (maxZ - minZ)
    this.values = new Uint8Array(this.width * this.height)
    const random = rng(317724)
    for (let i = 0; i < this.values.length; i++) this.values[i] = 244 + random() * 11
    const map = new T.DataTexture(this.values, this.width, this.height, T.RedFormat)
    map.name = '车窗 · 树下与岩脚的柔影'
    map.magFilter = T.LinearFilter
    map.minFilter = T.LinearMipmapLinearFilter
    map.generateMipmaps = true
    map.needsUpdate = true
    this.material = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true, aoMap: map })
    this.material.name = '归途 · 林下与滩岸'
    this.material.color.setScalar(1.09)
    this.material.addEventListener('dispose', () => map.dispose())
  }

  grid(start: number, end: number, step: number, bands: number[]) {
    this.from = start
    this.step = step
    this.bands = bands
    this.columns = Math.round((end - start) / step)
    this.points = new Float32Array((this.columns + 1) * bands.length * 3)
  }
  row(x: number, points: Point[]) {
    const data = this.points
    if (!data) return
    let index = Math.round((x - this.from) / this.step) * points.length * 3
    for (const p of points) {
      data[index++] = p[0]
      data[index++] = p[1]
      data[index++] = p[2]
    }
  }

  at = (x: number, z: number) => {
    const data = this.points
    if (!data || x < minX || x > maxX || z < minZ || z > maxZ) return land(x, z)
    const cell = Math.floor((x - this.from) / this.step)
    const stripe = this.bands.length * 3
    let lo = 0,
      hi = this.bands.length - 1
    while (hi - lo > 1) {
      const k = (hi + lo) >> 1
      if (this.bands[k] < z) lo = k
      else hi = k
    }
    // 顶点错位不超过格宽的三分之一，查中心格和相邻的八格即可。
    for (const u of candidates)
      for (const v of candidates) {
        const i = (cell + u) * stripe + (lo + v) * 3
        const y =
          interpolate(data, x, z, i, i + 3, i + stripe) ?? interpolate(data, x, z, i + stripe, i + 3, i + stripe + 3)
        if (y !== undefined) return y
      }
    return land(x, z)
  }

  /** 树干和石头落地处对环境光的遮蔽。与实时投影共用现有地面，不额外提交阴影平面。 */
  shade(x: number, z: number, r: number, power: number, rz = r) {
    const u = (x - minX) * this.sx - 0.5,
      v = (z - minZ) * this.sz - 0.5
    const a = r * this.sx,
      b = rz * this.sz
    const i0 = Math.max(0, Math.floor(u - a)),
      i1 = Math.min(this.width - 1, Math.ceil(u + a))
    const j0 = Math.max(0, Math.floor(v - b)),
      j1 = Math.min(this.height - 1, Math.ceil(v + b))
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const d = 1 - ((u - i) / a) ** 2 - ((v - j) / b) ** 2
        if (d <= 0) continue
        const index = i + j * this.width
        this.values[index] = Math.min(this.values[index], 255 * (1 - power * d * d))
      }
  }
  finish() {
    this.points = undefined
    this.bands = []
  }
}
