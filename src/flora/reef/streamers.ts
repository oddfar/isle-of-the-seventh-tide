import * as T from 'three'
import { cubic, pigment, type Strand } from '../../actors/shape'
import { clamp, mix, smooth } from '../../engine/math'
import { mark, type Link, type ReefRig } from './skin'

type Section = [横向: number, 高度: number, 纵向: number, 半宽: number]
type Bind = (z: number) => Link

/** 软鳍末端的每一排骨头随对应脊椎弯折，再有一层落后于脊椎的水流拖曳。 */
export function flowing(r: ReefRig, s: number, start: number, amount: number, name: string): Bind {
  const links = new Map<number, number>()
  const pieces: { id: number; ratio: number }[] = []
  function pair(i: number) {
    const p = r.rest[i]
    if (p.z <= start) return i
    const saved = links.get(i)
    if (saved !== undefined) return saved
    const id = r.bone(i, name + pieces.length, p.x, p.y, p.z)
    const ratio = clamp((p.z - start) / (48.76 - start))
    links.set(i, id)
    pieces.push({ id, ratio })
    return id
  }
  r.actions.push((f) => {
    for (const { id, ratio } of pieces) {
      const bend = amount * smooth(0.0, 0.91, ratio) * (0.71 + 0.31 * f.effort)
      const phase = f.phase - 2.91 * ratio + 0.73 * s
      const drift = Math.sin(f.time * 2.79 - 2.36 * ratio - 0.63 * s)
      const q = r.bones[id]
      q.rotation.set(
        0.086 * bend * Math.cos(phase - 0.71),
        0.093 * bend * Math.sin(phase + 0.39),
        0.11 * bend * (Math.sin(phase) + 0.63 * drift),
        'YXZ'
      )
      q.scale.y = 1 + bend * (0.084 * drift + 0.047 * Math.sin(phase))
    }
  })
  return (z) => {
    const link = r.along(z)
    return typeof link === 'number' ? pair(link) : [pair(link[0]), pair(link[1]), link[2]]
  }
}

/** 用扭转的横截面缀出一片纱鳍。曲线始末和宽度均以厘米定义。 */
function filament(r: ReefRig, path: Section[], bind: Bind, phase: number, weight = 1) {
  const g = r.fins,
    moon = r.form.kind === 'moon'
  const color = new T.Color()
  const root = moon ? 0x343394 : 0xfcc0a5,
    edge = moon ? 0x8bf6fd : 0xf5feff
  g.grid(
    r.low ? 4 : 8,
    r.low ? 14 : 28,
    (u, t) => {
      const angle = phase + 0.91 * Math.sin(5.43 * t + phase)
      const q = 2 * u - 1,
        size = cubic(path, t, 3)
      const x = cubic(path, t, 0) + q * size * Math.sin(angle) + size * (1 - q * q) * 0.21
      const y = cubic(path, t, 1) + q * size * Math.cos(angle)
      const z = cubic(path, t, 2)
      const rim = smooth(0.41, 1, Math.abs(q))
      color.copy(pigment(root)).lerp(pigment(edge), smooth(0.031, 0.59, t))
      color.lerp(pigment(moon ? 0xffdb9c : 0xfffaeb), rim * 0.71)
      const alpha = clamp((0.73 - 0.41 * t + 0.31 * rim) * weight)
      const glow = moon ? 0.121 + 0.36 * t * rim : 0.031 + 0.084 * rim
      const idx = g.v(x, y, z, color, mix(1.11, 0.87, u))
      g.skin(idx, bind(z), 12, t, glow, alpha, u)
    },
    false
  )
  if (moon) {
    const first = r.body.count,
      n = r.low ? 10 : 21,
      k = r.low ? 4 : 6
    const thread: Strand[] = []
    for (let i = 0; i <= n; i++) {
      const u = i / n
      thread.push([cubic(path, u, 0), cubic(path, u, 1), cubic(path, u, 2), mix(0.081, 0.047, u)])
    }
    r.body.stroke(0x7bdfdc, thread, [0, 1, 0], k, 1)
    for (let i = first; i < r.body.count; i++) {
      const z = thread[Math.floor((i - first) / k)][2]
      r.body.skin(i, bind(z), mark.metal, 0, 0.24)
    }
  }
}

export function laceTail(r: ReefRig, s: number, bind: Bind) {
  if (r.form.kind !== 'veil') return
  const bottom = s < 0
  const y = bottom ? -1.26 : 2.41
  filament(
    r,
    [
      [0, y, 9.21, 0.11],
      [s * 0.27, s * 7.93, 17.74, 1.73],
      [s * 1.66, s * 13.16, 25.89, 2.71],
      [s * 3.47, s * 17.94, 32.51, 2.41],
      [s * 1.94, s * 18.77, 39.14, 1.62],
      [s * 0.47, s * (bottom ? 16.64 : 16.87), 45.79, 0.73],
      [-s * 0.73, s * (bottom ? 16.09 : 17.81), 49.86, 0.014],
    ],
    bind,
    0.141 * s,
    0.73
  )
  filament(
    r,
    [
      [0, 0.73, 10.43, 0.04],
      [s * 0.6, s * 3.49, 17.46, 1.31],
      [-s * 1.47, s * 8.41, 23.41, 1.89],
      [-s * 3.74, s * 8.71, 31.43, 2.11],
      [-s * 1.79, s * 7.81, 39.93, 1.41],
      [s * 0.72, s * 9.21, 46.21, 0.011],
    ],
    bind,
    0.39 * s,
    0.58
  )
}

export function banners(r: ReefRig) {
  const veil = r.form.kind === 'veil',
    moon = r.form.kind === 'moon'
  if (!veil && !moon) return
  const a = r.anatomy
  const mantle = flowing(r, 1, veil ? -8 : -7, 1.11, '背鳍软条')
  if (veil) {
    filament(
      r,
      [
        [0, a.top(-17.41) - 0.51, -17.41, 0.039],
        [0.38, 15.46, -10.41, 1.68],
        [1.73, 18.42, -0.34, 2.61],
        [3.89, 16.53, 7.36, 2.01],
        [2.28, 13.43, 15.91, 0.73],
        [0.49, 14.34, 21.83, 0.031],
      ],
      mantle,
      0.14
    )
    filament(
      r,
      [
        [0, a.top(-1.31, -1) + 0.52, -1.31, 0.04],
        [0.18, -8.19, 3.61, 1.19],
        [0.73, -10.46, 9.14, 2.03],
        [1.69, -13.21, 13.41, 2.22],
        [1.34, -12.47, 18.84, 0.93],
        [0.71, -11.01, 23.64, 0.034],
      ],
      mantle,
      -0.34,
      0.73
    )
    return
  }
  filament(
    r,
    [
      [0, a.top(-24.13) - 0.71, -24.13, 0.061],
      [0.18, 26.83, -17.74, 0.94],
      [0.63, 31.66, -10.21, 0.91],
      [1.74, 32.91, -2.14, 0.47],
      [1.37, 30.81, 7.13, 0.24],
      [0.31, 29.07, 13.37, 0.011],
    ],
    mantle,
    0.14,
    0.93
  )
  for (const s of [-1, 1]) {
    const flow = flowing(r, s, -7, 0.89, '腹鳍流苏')
    const p = a.point(-6.48, s * 2.53, -0.431)
    const end: Section = [s * 8.29, -19.87 + s * 0.47, 27.61 + s * 2.31, 0.116]
    filament(
      r,
      [
        [p.x, p.y, p.z, 0.06],
        [s * 6.62, -16.91, -4.13, 0.62],
        [s * 8.17, -20.47, 3.93, 0.79],
        [s * 9.11, -22.67, 13.79, 0.46],
        [s * 8.77, -21.34 + s * 0.63, 22.94, 0.18],
        end,
      ],
      flow,
      s * 0.63,
      0.97
    )
    const first = r.body.count
    r.body.oval(0xfde5a2, end[0], end[1], end[2], 0.281, 0.329, 0.461, r.low ? 6 : 9, r.low ? 4 : 7)
    r.body.bindFrom(first, flow(end[2]), mark.metal, 0.81)
  }
}
