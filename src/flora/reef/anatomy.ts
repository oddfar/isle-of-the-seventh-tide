import * as T from 'three'
import { pigment } from '../../actors/shape'
import { clamp, mix, smooth } from '../../engine/math'
import type { Form, Rib } from './forms'

/** 按真实纵坐标做分段三次插值。限制端部斜率，避免尾柄、唇缘和鳃后出现内翻。 */
function interpolate(points: Rib[], i: number, t: number, k: 1 | 2 | 3) {
  const b = points[i],
    c = points[i + 1],
    a = points[Math.max(0, i - 1)],
    d = points[Math.min(points.length - 1, i + 2)]
  const slope = c[k] - b[k],
    length = c[0] - b[0]
  if (Math.abs(slope) < 0.00001) return b[k]
  const p = clamp(((c[k] - a[k]) * length) / ((c[0] - a[0]) * slope), 0, 2.3) * slope
  const q = clamp(((d[k] - b[k]) * length) / ((d[0] - b[0]) * slope), 0, 2.3) * slope
  return mix(b[k], c[k], t * t * (3 - 2 * t)) + t * (1 - t) * ((1 - t) * p - t * q)
}

export class Anatomy {
  readonly start: number
  readonly end: number
  readonly length: number
  readonly color = new T.Color()
  private readonly profile: Rib[]
  private readonly samples = 400
  constructor(readonly form: Form) {
    const ribs = form.ribs
    this.start = ribs[0][0]
    this.end = ribs[ribs.length - 1][0]
    this.length = this.end - this.start
    this.profile = []
    let i = 0
    for (let n = 0; n <= this.samples; n++) {
      const z = mix(this.start, this.end, n / this.samples)
      while (i + 2 < ribs.length && z > ribs[i + 1][0]) i++
      const t = clamp((z - ribs[i][0]) / (ribs[i + 1][0] - ribs[i][0]))
      const nose = smooth(this.start, -46.61, z)
      this.profile.push([
        z,
        mix(form.nose[0], interpolate(ribs, i, t, 1), nose),
        mix(0.923 * form.nose[1], interpolate(ribs, i, t, 2), nose),
        mix(0.829, interpolate(ribs, i, t, 3), nose),
      ])
    }
  }

  along(z: number) {
    return clamp((z - this.start) / this.length)
  }
  at(z: number, col: 1 | 2 | 3) {
    const u = this.along(z) * this.samples,
      i = Math.min(this.samples - 1, Math.floor(u))
    return mix(this.profile[i][col], this.profile[i + 1][col], u - i)
  }
  top(z: number, s = 1) {
    return this.at(z, 1) + s * this.at(z, 3)
  }
  side(z: number, y: number, s: number, d = 0) {
    const h = clamp((y - this.at(z, 1)) / this.at(z, 3), -1, 1)
    return s * (d + this.at(z, 2) * Math.sqrt(1 - h * h))
  }
  point(z: number, angle: number, depth = 0) {
    return new T.Vector3(
      (this.at(z, 2) + depth) * Math.sin(angle),
      this.at(z, 1) + (this.at(z, 3) + depth) * Math.cos(angle),
      z
    )
  }

  pigment(z: number, h: number) {
    const [back, side, belly, cream] = this.form.body
    const u = this.along(z)
    const tone = h + 0.058 * Math.sin(0.163 * z) + 0.039 * Math.cos(0.386 * z)
    const c = this.color.copy(pigment(cream)).lerp(pigment(belly), smooth(-0.93, -0.23, tone))
    c.lerp(pigment(side), smooth(-0.31, 0.46, tone))
    c.lerp(pigment(back), smooth(0.39, 1, tone))
    c.multiplyScalar(0.91 + 0.14 * smooth(0, 0.35, u) + 0.031 * Math.cos(4.21 * u))
    return c
  }
}
