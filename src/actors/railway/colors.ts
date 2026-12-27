import { colors } from '../palette'
import { Sculpt, type XYZ } from '../shape'

export const dye = {
  ...colors.conductor,
  lining: 0x142331,
  indigo: 0x2d4565,
  dust: 0x466384,
  piping: 0x68819a,
  thread: 0x8498a9,
  wool: 0xebe4cc,
  fold: 0xb6b9b2,
  scarlet: 0xc74738,
  claret: 0x702236,
  copper: 0xb67030,
  gold: 0xefad4b,
  glow: 0xffe29b,
  bright: 0xfff0cc,
  metal: 0x775035,
  hide: 0x754433,
  wax: 0x915c3a,
  cord: 0xbf8352,
  edge: 0x452a29,
  tip: 0x1e1a24,
  steel: 0x8795a1,
  silver: 0xcfd4cf,
  steelDeep: 0x46535f,
}

/** 归乡站的帽徽与肩章。两道铜轨尽头是初升的太阳，左右七道刻线仿潮纹。 */
export function sunrise(b: Sculpt, x: number, y: number, z: number, r: number, wing = true) {
  const c = dye,
    start = b.count
  b.oval(c.metal, 0, 0, 0.32, 2.52, 2.42, 0.51, 20, 8)
    .oval(c.gold, 0, 0, 0.19, 2.37, 2.31, 0.43, 20, 8)
    .oval(c.trim, 0, 0, 0.04, 2.04, 1.98, 0.37, 20, 8)
    .oval(c.scarlet, 0.01, 0.534, -0.337, 1.28, 1.03, 0.19, 14, 7)
    .oval(c.glow, 0, 0.54, -0.437, 1.09, 0.94, 0.13, 14, 7)
  const boundary: XYZ[] = [
    [-1.71, 0.19, -0.56],
    [0, 0.09, -0.661],
    [1.71, 0.19, -0.56],
  ]
  b.line(c.indigo, 0.22, boundary, 7, 3)
  b.line(
    c.gold,
    0.121,
    boundary.map(([a, h, d]) => [a, h + 0.11, d - 0.14]),
    5,
    3
  )
  for (const s of [-1, 1]) {
    b.stroke(
      c.glow,
      [
        [0.246 * s, 0.13, -0.54, 0.12, 0.08],
        [0.493 * s, -0.69, -0.516, 0.19, 0.16],
        [1.01 * s, -1.69, -0.411, 0.23, 0.09],
      ],
      [1, 0, 0],
      6,
      3
    )
    if (!wing) continue
    for (let i = 0; i < 3; i++) {
      const d = 1.34 - i * 0.68,
        width = 6.01 - i * 0.83
      b.stroke(
        i === 1 ? c.gold : c.glow,
        [
          [1.76 * s, d - 0.69, 0.04, 0.22, 0.11],
          [2.76 * s, d - 0.35, 0.091, 0.314, 0.159],
          [s * (width - 0.84), d - 0.26, 0.32, 0.21, 0.096],
          [s * width, d + 0.27, 0.57, 0.036, 0.024],
        ],
        [0, 1, 0],
        6
      )
    }
  }
  for (let i = 0; i < 3; i++) {
    const w = 0.41 + 0.28 * i,
      h = -0.289 - 0.45 * i
    b.line(
      c.copper,
      0.087,
      [
        [-w, h, -0.427],
        [0, h - 0.03, -0.451],
        [w, h, -0.427],
      ],
      5
    )
  }
  b.transform(start, (p) => {
    p.multiplyScalar(r / 2.5)
    p.x += x
    p.y += y
    p.z += z
  })
}
