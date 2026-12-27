import * as T from 'three'
import { Sculpt, clamp, tau, type XYZ } from '../shape'

/** 所有部件用厘米在同一工坊内制作，装入留声机时才转换为世界米制。 */
export const alloy = {
  ebony: 0x291e23,
  walnut: 0x7b3928,
  deepWood: 0x502526,
  black: 0x11151c,
  ink: 0x122330,
  blue: 0x123746,
  dark: 0x0d4047,
  teal: 0x126067,
  garnet: 0xb53424,
  bronze: 0x834725,
  umber: 0x583322,
  copper: 0xb4632e,
  gold: 0xe5a34b,
  pale: 0xffdd85,
  edge: 0xffecb2,
}
export interface Finish {
  metal: T.MeshPhongMaterial
  enamel: T.MeshPhongMaterial
}
export function enamels(): Finish {
  return {
    metal: new T.MeshPhongMaterial({ vertexColors: true, side: T.DoubleSide, specular: 0x8c6739, shininess: 47 }),
    enamel: new T.MeshPhongMaterial({ vertexColors: true, side: T.DoubleSide, specular: 0x677c79, shininess: 58 }),
  }
}
type Direction = 'x' | 'y' | 'z'
type Pair = [number, number]

/** 把竖立车好的零件转到装配面。三种放置方式都保持三角形绕序。 */
function mount(b: Sculpt, start: number, p: XYZ, axis: Direction) {
  b.transform(start, (v) => {
    if (axis === 'x') v.set(v.y, -v.x, v.z)
    if (axis === 'z') v.set(v.x, -v.z, v.y)
    v.x += p[0]
    v.y += p[1]
    v.z += p[2]
  })
}
export function turn(b: Sculpt, color: number, p: XYZ, shape: Pair[], axis: Direction = 'y', sides = 24) {
  const first = b.count
  // 尖端共用一个顶点，避免端盖半数三角形面积为零。
  let last = 0
  for (let j = 0; j < shape.length; j++) {
    const [h, r] = shape[j],
      row = b.count
    if (!r) b.v(0, h, 0, color, 0.96)
    else
      for (let i = 0; i < sides; i++) {
        const angle = (i * tau) / sides
        const light = 0.88 + 0.12 * Math.cos(angle - 0.46) + Math.sin(angle * 3.0 + 0.41) * 0.036
        b.v(r * Math.sin(angle), h, r * Math.cos(angle), color, light)
      }
    if (j)
      for (let i = 0; i < sides; i++) {
        const k = (i + 1) % sides
        if (!r) b.face(last + i, last + k, row)
        else if (!shape[j - 1][1]) b.face(last, row + k, row + i)
        else {
          b.face(last + i, last + k, row + i)
          b.face(last + k, row + k, row + i)
        }
      }
    last = row
  }
  mount(b, first, p, axis)
}
export function button(
  b: Sculpt,
  c: number,
  p: XYZ,
  r: number,
  h: number,
  axis: Direction = 'y',
  sides = r > 3 ? 20 : r > 1.3 ? 16 : 12
) {
  const e = Math.min(r * 0.16, h * 0.26)
  turn(
    b,
    c,
    p,
    [
      [0, 0],
      [0, r - e],
      [e, r],
      [h - e, r],
      [h, r - e],
      [h, 0],
    ],
    axis,
    sides
  )
}
export function ring(
  b: Sculpt,
  c: number,
  p: XYZ,
  r: number,
  wire: number,
  axis: Direction = 'y',
  segments = r > 5 ? 32 : r > 2 ? 22 : 14,
  facets = 5
) {
  const first = b.count
  // 管的两向均闭合，色泽与法线跨过焊口连续。
  for (let i = 0; i < facets; i++) {
    const a = (tau * i) / facets,
      y = wire * Math.sin(a),
      wide = r + wire * Math.cos(a)
    for (let j = 0; j < segments; j++) {
      const z = (j * tau) / segments
      b.v(wide * Math.sin(z), y, wide * Math.cos(z), c, 0.91 + 0.11 * Math.cos(z - 0.46))
    }
  }
  for (let i = 0; i < facets; i++)
    for (let j = 0; j < segments; j++) {
      const curr = first + i * segments,
        next = first + ((i + 1) % facets) * segments,
        k = (j + 1) % segments
      b.face(curr + j, curr + k, next + j)
      b.face(curr + k, next + k, next + j)
    }
  mount(b, first, p, axis)
}

/** 方形木板的直边保留平整法线，四角用窄圆弧和斜切收口。 */
export function board(
  b: Sculpt,
  c: number,
  p: XYZ,
  w: number,
  h: number,
  d: number,
  r: number,
  edge: number,
  axis: Direction = 'y'
) {
  const first = b.count
  const e = Math.min(edge, h * 0.48, r * 0.94)
  const perCorner = r > 0.9 ? 5 : r > 0.28 ? 3 : 2,
    n = 4 * perCorner
  const rows: Pair[] = [
    [-h / 2, e],
    [-h / 2 + e, 0],
    [h / 2 - e, 0],
    [h / 2, e],
  ]
  function point(i: number, y: number, inset: number) {
    const corner = Math.floor(i / perCorner),
      a = corner * Math.PI * 0.5 + ((i % perCorner) * Math.PI * 0.5) / (perCorner - 1)
    const x = (corner < 2 ? 1 : -1) * (w / 2 - r) + Math.sin(a) * (r - inset)
    const z = (corner === 0 || corner === 3 ? 1 : -1) * (d / 2 - r) + Math.cos(a) * (r - inset)
    b.v(x, y, z, c, 0.76 + 0.29 * clamp(0.5 + y / h))
  }
  b.grid(n, 3, (_u, _v, i, j) => point(i, ...rows[j]))
  for (const sign of [-1, 1]) {
    const y = sign * h * 0.5,
      mid = b.v(0, y, 0, c, sign > 0 ? 1.05 : 0.76)
    for (let i = 0; i < n; i++) point(i, y, e)
    for (let i = 0; i < n; i++) b.face(mid, mid + 1 + ((i + 1) % n), mid + 1 + i, sign > 0)
  }
  mount(b, first, p, axis)
}

export function stud(b: Sculpt, p: XYZ, axis: Direction = 'y', r = 0.53) {
  const first = b.count
  turn(
    b,
    alloy.bronze,
    [0, 0, 0],
    [
      [0, r],
      [0.119, r],
      [0.17, r * 0.81],
    ],
    'y',
    9
  )
  turn(
    b,
    alloy.pale,
    [0, 0, 0],
    [
      [0.16, r * 0.82],
      [0.232, r * 0.68],
      [0.24, 0],
    ],
    'y',
    9
  )
  const u = r * 0.47
  b.line(
    alloy.umber,
    0.046,
    [
      [-u, 0.243, u * 0.5],
      [u, 0.243, -u * 0.5],
    ],
    4
  )
  mount(b, first, p, axis)
}

/** 包角上的四芒星和潮线刻度，在一个平面内做嵌片。 */
export function gleam(b: Sculpt, c: number, p: XYZ, r: number, axis: Direction = 'z') {
  const first = b.count
  const top = b.v(0, r * 0.12, 0, c)
  for (let i = 0; i < 8; i++) {
    const a = (tau * i) / 8,
      f = i % 2 ? r * 0.25 : r
    b.v(Math.cos(a) * f * 0.7, 0, Math.sin(a) * f, c, i % 2 ? 1 : 0.76)
  }
  for (let i = 0; i < 8; i++) b.face(top, top + 1 + ((i + 1) % 8), top + 1 + i)
  mount(b, first, p, axis)
}

/** 旋转轴承的圆弧尺。径向小刻线作为同一块冲压件。 */
export function scaleTicks(
  b: Sculpt,
  c: number,
  p: XYZ,
  r: number,
  n: number,
  axis: Direction = 'y',
  start = 0,
  arc = tau
) {
  const first = b.count
  for (let i = 0; i < n; i++) {
    const a = start + (arc * i) / (arc === tau ? n : n - 1),
      x = Math.sin(a),
      z = Math.cos(a)
    const inner = r - (i % 5 === 0 ? 0.92 : 0.48)
    b.line(
      c,
      i % 5 === 0 ? 0.082 : 0.057,
      [
        [inner * x, 0, inner * z],
        [r * x, 0, r * z],
      ],
      4
    )
  }
  mount(b, first, p, axis)
}
