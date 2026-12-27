import * as T from 'three'
import { Sculpt, joint, smooth, tau, type XYZ } from '../shape'
import { alloy as c, button, ring, turn, type Finish } from './workshop'

export const mouth = new T.Vector3(-39.1, 71.5, 3.8)
export const forward = new T.Vector3(-0.095, 0.41, 0.907).normalize()
const petals = 12
const divisions = petals * 8
const ribs = 18
const pitch = tau / petals
const innerGold = new T.Color(0xf1a843)
const innerLight = new T.Color(0xffcd6c)
const enamel = new T.Color(0x256969)
const enamelBright = new T.Color(0x39827e)
const throat = new T.Color(0x662e1e)

/** 号口的卷边并不共面。每瓣中间向外鼓，焊缝收低，最外沿向外再反卷。 */
function petal(a: number, t: number, extra = 0, depth = 0): XYZ {
  const scallop = 0.5 + 0.5 * Math.cos(a * petals)
  const bell = smooth((t - 0.18) / 0.82)
  const radius = 2.62 + 3.1 * t + 7.61 * t * t + 18.28 * t ** 4 + bell * (0.41 + 1.56 * scallop ** 0.64) + extra
  const z = -40 * (1 - t) ** 1.43 + (scallop - 0.46) * 2.65 * bell + depth
  return [Math.cos(a) * radius, Math.sin(a) * radius, z]
}

function trumpet(b: Sculpt) {
  const tone = new T.Color()
  // 两层独立的铜皮，内部保留由喉管到翻边的锤痕和抛光脊。
  for (const inside of [false, true]) {
    b.grid(
      divisions,
      ribs,
      (s, t) => {
        const a = s * tau,
          grain = 0.5 + 0.5 * Math.cos(a * petals)
        const brush = 0.026 * Math.sin(37 * a + 4 * t) + 0.019 * Math.cos(101 * a - 7 * t)
        if (inside) {
          tone
            .copy(throat)
            .lerp(innerGold, smooth((t - 0.05) / 0.75))
            .lerp(innerLight, smooth((t - 0.69) / 0.35) * 0.8)
          const reflection = 0.7 + 0.22 * grain + 0.21 * Math.sin(petals * a + 0.72) + brush
          const stripe = 1 - 0.19 * Math.exp(-((t - 0.86) ** 2) / 0.00063)
          b.v(...petal(a, t, -0.16, 0.11), tone, reflection * (0.62 + 0.49 * t) * stripe)
        } else {
          tone.copy(enamel).lerp(enamelBright, grain * 0.8)
          b.v(...petal(a, t), tone, (0.66 + 0.22 * grain + brush) * (0.79 + 0.31 * t))
        }
      },
      true,
      inside
    )
  }
  for (const [z, r, color] of [
    [-40, 2.52, c.umber],
    [-39.5, 2.45, c.black],
  ] as const)
    button(b, color, [0, 0, z], r, 0.45, 'z', 24)
  for (const z of [-38.4, -35.6, -31.6]) {
    const t = 1 - (-z / 40) ** (1 / 1.43)
    ring(b, c.copper, [0, 0, z], petal(0, t)[0], 0.22, 'z', 30)
  }
  // 整圈在两向闭合，口沿和花瓣共享等分角，转到斜侧时也不出现断口。
  for (const [dr, dz, size, color, n] of [
    [0, 0, 0.62, c.copper, 8],
    [-0.12, 0.34, 0.43, c.pale, 7],
  ] as const) {
    const first = b.count
    for (let i = 0; i < n; i++)
      for (let j = 0; j < divisions; j++) {
        const a = (i * tau) / n,
          t = (j * tau) / divisions
        b.v(...petal(t, 1, dr + size * Math.cos(a), dz + size * Math.sin(a)), color, 0.9 + 0.14 * Math.sin(a))
      }
    for (let i = 0; i < n; i++)
      for (let j = 0; j < divisions; j++) {
        const curr = first + i * divisions,
          next = first + ((i + 1) % n) * divisions,
          k = (j + 1) % divisions
        b.face(curr + j, curr + k, next + j)
        b.face(curr + k, next + k, next + j)
      }
  }
  // 两道嵌线压在同一片铜皮上，微凸的横截面保持连续高光。
  for (const [t, size, color, outer] of [
    [0.976, 0.00218, c.umber, false],
    [0.949, 0.00172, c.pale, false],
    [0.938, 0.00146, c.bronze, false],
    [0.922, 0.00238, c.gold, true],
  ] as const) {
    b.grid(
      divisions,
      2,
      (s, v) => {
        const h = 1 - Math.abs(2 * v - 1)
        b.v(
          ...petal(
            s * tau,
            t + (2 * v - 1) * size,
            outer ? 0.09 : -0.19,
            outer ? -0.21 - 0.08 * h : 0.274 + 0.082 * h
          ),
          color,
          0.84 + 0.2 * h
        )
      },
      true,
      !outer
    )
  }
  for (let k = 0; k < petals; k++) {
    const a = k * pitch,
      seam = a + 0.5 * pitch
    const spine = Array.from({ length: ribs - 2 }, (_, i) => (i + 3) / ribs)
    b.line(
      c.bronze,
      0.19,
      spine.map((t) => petal(seam, t, -0.13, 0.14)),
      4
    )
    b.line(
      c.pale,
      0.091,
      spine.map((t) => petal(seam - 0.004, t, -0.26, 0.24)),
      4
    )
    b.line(
      c.gold,
      0.26,
      spine.map((t) => petal(seam, t, 0.14, -0.12)),
      5
    )
    b.line(
      c.gold,
      0.092,
      spine.slice(4, -2).map((t) => petal(a, t, 0.15, -0.25)),
      4
    )
    // 单面压花沿喇叭曲率铺开，花尖嵌青釉，中心点一枚黄铜铆钉。
    for (const sign of [-1, 1]) {
      const arc = Array.from({ length: 12 }, (_, i) => {
        const u = i / 11,
          theta = a + sign * (0.063 + 0.128 * u)
        return petal(theta, 0.95 + 0.011 * Math.sin(u * Math.PI), -0.32, 0.38)
      })
      b.line(c.bronze, 0.082, arc, 4)
      b.line(
        c.gold,
        0.113,
        spine.slice(8, -1).map((t) => petal(a + sign * (0.012 + 0.124 * (t - 0.62)), t, 0.15, -0.24)),
        4
      )
    }
    const [x, y, z] = petal(a, 0.958, -0.18, 0.48)
    b.oval(c.bronze, x, y, z, 0.94, 0.94, 0.27, 9, 3)
    b.oval(c.teal, x, y, z + 0.08, 0.71, 0.71, 0.33, 9, 4)
    b.oval(c.edge, x - 0.17, y + 0.28, z + 0.38, 0.16, 0.13, 0.06, 6, 3)
    const v = petal(seam, 1, 0, 0.16)
    b.oval(c.pale, ...v, 0.77, 0.77, 0.66, 8, 4)
  }
}

/** 大弯管沿底座后方绕至花口，气柱在喉管处与号身相切。 */
export function horn(parent: T.Group, paint: Finish) {
  const b = new Sculpt()
  const origin: XYZ = [-32.5, 24.5, -19.5]
  turn(b, c.umber, origin, [
    [0, 6.1],
    [0.48, 6.13],
    [0.87, 5.88],
    [1.08, 0],
  ])
  turn(b, c.gold, origin, [
    [0.75, 5.87],
    [1.17, 5.86],
    [1.38, 4.78],
    [2.12, 4.41],
    [2.47, 4],
    [12.52, 4],
    [12.88, 3.74],
    [13.2, 0],
  ])
  turn(b, c.dark, origin, [
    [2.6, 4.05],
    [3.14, 4.18],
    [10.53, 4.18],
    [11.3, 4],
  ])
  for (const y of [26.04, 27.85, 35.06, 36.16]) ring(b, c.pale, [origin[0], y, origin[2]], 4.29, 0.21)
  const base = mouth.clone().addScaledVector(forward, -40)
  const end = base.clone().addScaledVector(forward, -3.3)
  const turnPoint: XYZ = [-33.8, 46.6, -39.53]
  b.stroke(
    c.gold,
    [
      [-32.5, 36, -19.5, 3.5],
      [-32.5, 39.4, -19.5, 3.4],
      [-32.5, 41.9, -22.3, 3.26],
      [-32.7, 42.71, -30.4, 3.29],
      [-32.9, 43.5, -36.95, 3.29],
      [...turnPoint, 3.34],
      [-34.34, 50.66, -39.54, 3.32],
      [end.x, end.y, end.z, 3.21],
      [base.x, base.y, base.z, 3.07],
    ],
    [1, 0, 0],
    16,
    4,
    (a) => 0.88 + 0.16 * Math.cos(a + 0.48)
  )
  for (const z of [-25.6, -27.1, -33.5]) ring(b, c.bronze, [-32.72, 42.62, z], 3.44, 0.27, 'z')
  button(b, c.dark, [-32.5, 33, -15.51], 1.27, 1.3, 'z', 14)
  button(b, c.pale, [-32.5, 33, -14.22], 0.91, 0.54, 'z', 10)
  const start = b.count
  trumpet(b)
  const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), forward)
  b.transform(start, (p) => p.applyQuaternion(q).add(mouth))
  // 将号筒连同弯管烧焊为一个刚体，活动关节位于基座轴心。
  const unit = joint(parent, '十二瓣潮花号筒')
  unit.position.set(...origin)
  b.transform(0, (p) => p.sub(unit.position))
  b.finish(unit, '铜胎掐丝、喉口与青釉外壳', paint.metal)
  return unit
}
