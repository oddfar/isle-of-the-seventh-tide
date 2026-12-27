import { DynamicDrawUsage, Group, Vector3, type Float32BufferAttribute } from 'three'
import { Sculpt, clamp, cloth, clothBuffer, mix, tau } from '../shape'
import { colors as c } from './colors'

/** 竿柄位于局部原点，竹身沿 +Y，导线环位于 −Z 一侧。 */
const start = 13.17,
  end = 212.63
const knots = [16.74, 34.21, 57.44, 78.43, 98.71, 119.16, 139.74, 157.41, 174.37, 188.76, 201.21, end]
const guides = [26.34, 68.41, 104.47, 136.41, 163.77, 185.48, 201.21, end]
const width = (y: number) => mix(1.367, 0.526, clamp((y - start) / (end - start)) ** 0.81)
const eyeSize = (y: number) => mix(2.04, 0.862, clamp((y - start) / (end - start)) ** 0.624)
const eyeZ = (y: number) => -width(y) - eyeSize(y) - 0.371
const length = end - start

function sleeve(b: Sculpt, color: number, y: number, h: number, r: number, n = 10) {
  b.loft(
    color,
    [
      [y - h, r, r],
      [y + h, r, r],
    ],
    n,
    1,
    (a, t) => 0.81 + 0.16 * t + 0.13 * Math.cos(a * 2 + 0.14)
  )
}

function cane(b: Sculpt) {
  const turn = 10
  const stops = Array.from({ length: 37 }, (_, i) => mix(start, end, i / 36))
  for (const y of knots) for (const d of [-1.23, -0.47, 0.31, 0.89]) if (y + d < end) stops.push(y + d)
  stops.sort((a, b) => a - b)
  b.grid(turn, stops.length - 1, (u, _v, i, j) => {
    const y = stops[j],
      a = tau * u
    let color = 0.98,
      extra = 0
    for (const node of knots) {
      const d = y - node
      if (Math.abs(d) < 1.36) {
        const rim = Math.exp(-d * d * 2.35)
        extra = 0.114 * rim
        color += 0.26 * rim - 0.31 * Math.exp(-((d + 0.61) ** 2) * 13)
      }
    }
    const r = width(y) + extra + 0.023 * Math.sin(3 * a + 0.038 * y)
    const light = (0.93 + 0.156 * Math.sin(a + 0.16) + 0.049 * Math.sin(5.1 * a - y * 0.045)) * color
    b.v(r * Math.sin(a), y, r * Math.cos(a), i === 1 || i === 6 ? c.pith : c.reed, light)
  })
  for (const y of knots) {
    const r = width(y)
    sleeve(b, c.node, y - 0.553, 0.093, r + 0.096, turn)
    sleeve(b, c.pith, y - 0.323, 0.052, r + 0.134, turn)
  }
  // 旧漆有两道接竿箍。最细一段绕上朱线，便于在迎光的水面上辨认竿尖。
  for (const [y, h] of [
    [78.43, 3.911],
    [157.41, 2.77],
  ]) {
    const r = width(y)
    sleeve(b, c.ink, y, h, r + 0.18)
    sleeve(b, c.enamel, y, 0.53 * h, r + 0.211)
    for (const s of [-1, 1]) {
      sleeve(b, c.brass, y + s * h, 0.276, r + 0.23)
      sleeve(b, c.bright, y + s * h * 0.747, 0.083, r + 0.231)
    }
  }
  for (const [i, y] of guides.entries()) {
    const last = i === guides.length - 1
    const radius = eyeSize(y),
      depth = eyeZ(y),
      w = width(y)
    // 抛光铜边和内侧瓷圈放在同一圈倒角中，竿稍上的小环也保留透空。
    const brass = 0.142 + 0.043 * radius
    b.grid(14, 6, (u, v) => {
      const ring = u * tau,
        bevel = v * tau
      const r = radius + brass * Math.cos(bevel)
      const color = v < 0.19 || v > 0.81 ? c.brass : v < 0.34 ? c.copper : v < 0.59 ? c.ink : c.bright
      b.v(
        r * Math.sin(ring),
        y - brass * Math.sin(bevel),
        depth + r * Math.cos(ring),
        color,
        0.91 + 0.11 * Math.cos(ring)
      )
    })
    for (const s of [-1, 1]) {
      const foot = last ? -2.07 : 2.33 * s
      b.line(
        c.copper,
        0.19,
        [
          [s * w * 0.49, y + foot, -w * 0.86],
          [s * w * 0.569, y + foot * 0.67, -w - 0.241],
          [s * radius * 0.714, y, depth + radius * 0.697],
        ],
        5
      )
    }
    const part = last ? -1.81 : 0,
      band = last ? 1.932 : 2.47
    sleeve(b, i > 5 ? c.clay : c.blue, y + part, band, w + 0.167)
    for (const s of [-1, 1]) {
      sleeve(b, c.brass, y + part + s * band * 0.97, 0.139, w + 0.201)
      sleeve(b, i > 5 ? c.ruby : c.rose, y + part + s * band * 0.637, 0.16, w + 0.178)
    }
  }
  b.oval(c.bright, 0, end + 0.049, 0, 0.72, 0.416, 0.72, 12, 6)
}

/**
 * 沿竹身逐段积分切线，弯得越厉害越不能缩短竿身。
 * 竹节、铜箍与导环跟着相同的截面运动，末环圆心也是鱼线起点。
 */
export function bamboo(parent: Group, tip: Group) {
  const b = new Sculpt()
  cane(b)
  const mesh = b.finish(parent, '焙竹、接竿箍与八枚导线环', cloth)
  const { live, rest, positions } = clothBuffer(mesh, 191)
  const normals = mesh.geometry.getAttribute('normal') as Float32BufferAttribute
  normals.setUsage(DynamicDrawUsage)
  const basis = normals.array.slice()
  const divisions = 36,
    step = length / divisions
  const stations = Array.from({ length: divisions + 1 }, () => ({
    p: new Vector3(),
    right: new Vector3(),
    axis: new Vector3(),
    normal: new Vector3(),
  }))
  // 圆周上顶点的弯曲量一致。为每个不同的截面缓存一次插值，由整圈共用。
  const slices: { j: number; f: number; over: number }[] = []
  const ids = new Map<number, number>()
  const offsets = new Uint16Array(rest.length / 3)
  for (let i = 0; i < offsets.length; i++) {
    const y = rest[i * 3 + 1]
    let id = ids.get(y)
    if (id === undefined) {
      const onRod = clamp(y, start, end)
      const u = (onRod - start) / step,
        j = Math.min(divisions - 1, Math.floor(u))
      id = slices.length * 12
      slices.push({ j, f: u - j, over: y - onRod })
      ids.set(y, id)
    }
    offsets[i] = id
  }
  const axes = new Float64Array(slices.length * 12)
  const v = new Vector3()
  return (bend: number, veer: number, shiver: number) => {
    for (let i = 0; i <= divisions; i++) {
      const t = i / divisions
      const { p, axis, right, normal } = stations[i]
      const angle = bend * t * (0.331 + t * (0.493 + 0.176 * t)) + shiver * t * t * (t - 0.462) * 1.824
      const side = veer * t * (0.28 + 0.72 * t)
      const cs = Math.cos(side),
        ss = Math.sin(side),
        ca = Math.cos(angle),
        sa = Math.sin(angle)
      right.set(cs, -ss, 0)
      axis.set(ss * ca, cs * ca, -sa)
      normal.set(ss * sa, cs * sa, ca)
      if (i) {
        const prev = stations[i - 1]
        p.copy(prev.p).addScaledVector(v.addVectors(prev.axis, axis).normalize(), step)
      } else p.set(0, start, 0)
    }
    for (let i = 0, k = 0; i < slices.length; i++, k += 12) {
      const { j, f, over } = slices[i]
      const a = stations[j],
        b = stations[j + 1]
      for (let d = 0; d < 3; d++) {
        const axis = mix(a.axis.getComponent(d), b.axis.getComponent(d), f)
        axes[k + d] = mix(a.p.getComponent(d), b.p.getComponent(d), f) + axis * over
        axes[k + 3 + d] = mix(a.right.getComponent(d), b.right.getComponent(d), f)
        axes[k + 6 + d] = axis
        axes[k + 9 + d] = mix(a.normal.getComponent(d), b.normal.getComponent(d), f)
      }
    }
    const n = normals.array
    for (let i = 0, k = 0; i < offsets.length; i++, k += 3) {
      const j = offsets[i]
      const x = rest[k],
        z = rest[k + 2]
      const nx = basis[k],
        ny = basis[k + 1],
        nz = basis[k + 2]
      // 局部横向只在 XY 平面内转动，高频更新时跳过横向的零分量。
      live[k] = axes[j] + axes[j + 3] * x + axes[j + 9] * z
      live[k + 1] = axes[j + 1] + axes[j + 4] * x + axes[j + 10] * z
      live[k + 2] = axes[j + 2] + axes[j + 11] * z
      n[k] = axes[j + 3] * nx + axes[j + 6] * ny + axes[j + 9] * nz
      n[k + 1] = axes[j + 4] * nx + axes[j + 7] * ny + axes[j + 10] * nz
      n[k + 2] = axes[j + 8] * ny + axes[j + 11] * nz
    }
    const last = stations[divisions]
    tip.position.copy(last.p).addScaledVector(last.normal, eyeZ(end))
    tip.quaternion.setFromUnitVectors(v.set(0, 1, 0), last.axis)
    positions.needsUpdate = normals.needsUpdate = true
  }
}
