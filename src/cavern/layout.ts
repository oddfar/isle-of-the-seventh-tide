import { clamp, curve, gap, mix, noise, smooth, type XZ } from '../engine/math'
import type { Anchor } from '../engine/player'

export const post = [32, -24] as XZ
export const locker = [55.5, -4.75] as XZ
export const bound = [32, -7] as XZ
export const waterHigh = 1.46,
  waterLow = -0.4
export const quay = 2.46
export const marks = {
  up: [32, 21.5],
  mailwoman: [32, -23.8],
  dynamo: [55.5, -3.5],
  rib: [10.4, -7.3],
  hold: [31.95, -1.58],
  cascade: [50.2, -19.5],
  before: [34.19, -19.76],
  now: [35.4, -19.76],
  after: [36.61, -19.76],
} as const satisfies Record<string, XZ>
export type Below = keyof typeof marks
export const isBelow = (v: string): v is Below => Object.hasOwn(marks, v)
export const postName: Record<Below, string> = {
  up: '上行石阶',
  mailwoman: '阿沅',
  dynamo: '转轮发电机',
  rib: '鲸骨滩',
  hold: '沉没的邮船',
  cascade: '流萤瀑',
  before: '潮前信筒',
  now: '今夕信筒',
  after: '潮后信筒',
}
export const firstStep = (): Anchor => ({ x: 32, z: 18.47, facing: 0, heading: 0, pitch: 0.182, range: 4.29 })
export const roomFactor = (x: number, z: number) =>
  smooth(5.72, 3.38, Math.max(Math.abs(x - 32) - 1.4, Math.abs(z + 24)))

type Point = [number, number, number, number]
/** 每个点依次是东坐标、南坐标、路面海拔、岸宽。潮水改变可行范围，不移动脚下石阶。 */
export const erosion: Point[][] = [
  [
    [32, 22.4, 6.1, 3.7],
    [32, 17.1, 6.1, 4.2],
    [27, 14.45, 5.75, 3.2],
    [20, 12, 4.73, 2.1],
    [12, 6, 3.61, 3.2],
    [10, -1, 3.32, 3.15],
    [10, -10, 3.43, 4.62],
    [15, -15.8, 2.91, 2.6],
    [23, -17.8, quay, 2.5],
    [32, -18.68, quay, 3.4],
  ],
  [
    [32, 17.1, 6.1, 4.2],
    [37, 13.3, 5.34, 2.7],
    [46, 10.96, 4.67, 2.78],
    [50, 5.8, 3.79, 3.12],
    [55.2, 1.3, 3.36, 3.28],
    [55.2, -5.7, 3.31, 4.14],
    [51.8, -11.4, 2.95, 2.45],
    [49.9, -19.3, 3.1, 3.29],
    [44.8, -18.3, quay, 1.96],
    [39, -17.4, quay, 1.93],
    [32, -18.68, quay, 3.4],
  ],
  [
    [32, 17.1, 6.1, 3.6],
    [32.5, 12, 4.11, 2.15],
    [31, 6.65, 1.65, 2.04],
    [33.05, 3.13, 0.37, 1.86],
    [32, -2, 0.15, 3.95],
    [31.25, -8, 0.21, 1.85],
    [32.1, -13.02, 1.42, 1.69],
    [32, -18.68, quay, 3.4],
  ],
]
export const windings = erosion.map((line) =>
  curve(
    line.map(([x, z]) => [x, z]),
    6
  )
)

const side = 201,
  step = 0.375,
  x0 = -5,
  z0 = -45
export const grid = new Float32Array(side * side)
const verge = new Float32Array(grid.length)
const width = new Float32Array(grid.length)
const index = (x: number, z: number) => x + z * side
export const floorCoord = (i: number): XZ => [x0 + (i % side) * step, z0 + Math.floor(i / side) * step]
export const gridSize = side

function warm() {
  grid.fill(-3)
  verge.fill(100)
  for (const path of erosion)
    for (let k = 1; k < path.length; k++) {
      const [x0, z0, y0, r0] = path[k - 1],
        [x1, z1, y1, r1] = path[k]
      const dx = x1 - x0,
        dz = z1 - z0
      const n = 1 / (dx * dx + dz * dz)
      for (let i = 0; i < grid.length; i++) {
        const [x, z] = floorCoord(i)
        const t = clamp(((x - x0) * dx + (z - z0) * dz) * n)
        const d = Math.hypot(x - x0 - dx * t, z - z0 - dz * t)
        const radius = mix(r0, r1, t)
        if (d < verge[i]) {
          verge[i] = d
          grid[i] = mix(y0, y1, t)
          width[i] = radius
        }
      }
    }
  for (let i = 0; i < grid.length; i++) {
    const [x, z] = floorCoord(i),
      d = verge[i],
      road = grid[i]
    const v = noise(x * 0.45, z * 0.45),
      f = noise(x * 1.41, z * 1.41),
      u = noise(x * 0.16, z * 0.16)
    const edge = d - width[i] + 0.66 * v + 0.14 * f + 0.61 * u
    let h = mix(
      road + 0.027 * f + 0.14 * v * smooth(0.85, 2.3, d),
      -2.8,
      smooth(0.21, 3.25, edge) * smooth(1.13, 2.29, d)
    )
    // 台面固定标高，前后有足够的取景和迂回空间。
    const postPad = Math.max(Math.abs(x - post[0]) - 7.27, Math.abs(z - post[1]) - 5.86)
    h = mix(h, quay, smooth(3.84, 0.5, postPad))
    const starts: Point[] = [
      [55.5, -4.2, 3.31, 2.31],
      [32, 21, 6.1, 3.5],
      [10.4, -7.3, 3.42, 2.85],
      [32, -1.52, 0.15, 2.89],
      [50.2, -19.5, 3.1, 2.8],
    ]
    for (const [x1, z1, y1, r] of starts) {
      const a = Math.hypot(x - x1, z - z1)
      if (a < r + 2.32) h = mix(h, y1, smooth(r + 2.32, r, a))
    }
    grid[i] = h
  }
  // 两次小范围平滑消除路径在分叉处切换最近段带来的折角。
  for (let n = 0; n < 3; n++) {
    const source = grid.slice()
    for (let j = 1; j < side - 1; j++)
      for (let i = 1; i < side - 1; i++) {
        const k = index(i, j)
        grid[k] = source[k] * 0.5 + (source[k - 1] + source[k + 1] + source[k - side] + source[k + side]) * 0.125
      }
  }
}
let ready = false
export function prepareFloor() {
  if (!ready) {
    warm()
    ready = true
  }
}
const sample = (field: Float32Array, x: number, z: number) => {
  const u = clamp((x - x0) / step, 0, side - 1.0001),
    v = clamp((z - z0) / step, 0, side - 1.0001)
  const i = Math.floor(u),
    j = Math.floor(v)
  const a = index(i, j),
    b = a + side
  return mix(mix(field[a], field[a + 1], u - i), mix(field[b], field[b + 1], u - i), v - j)
}
export const floorY = (x: number, z: number) => sample(grid, x, z)
export const bankDistance = (x: number, z: number) => sample(verge, x, z)
export const rough = (x: number, z: number) =>
  Math.hypot(floorY(x + 0.22, z) - floorY(x - 0.22, z), floorY(x, z + 0.22) - floorY(x, z - 0.22)) / 0.44
export const walkway = (x: number, z: number) => bankDistance(x, z) - 1.27
export function place(p: XZ) {
  if (gap(p, post) < 9) return '候潮邮局'
  if (gap(p, marks.dynamo) < 7) return '水车机房'
  if (gap(p, marks.cascade) < 7) return '流萤瀑'
  if (gap(p, marks.rib) < 9) return '鲸骨滩'
  if (gap(p, marks.hold) < 8) return '沉船浅滩'
  return '听潮窟'
}
