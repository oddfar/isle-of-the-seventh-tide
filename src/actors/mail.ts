import { CanvasTexture, Group, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from 'three'
import { Sculpt, cloth, joint, tau, type XYZ } from './shape'
import { metal } from './palette'

export const parcel = {
  oxblood: 0x702d34,
  scarlet: 0xaa4236,
  red: 0x933135,
  band: 0x4a2d32,
  wine: 0x581e2b,
  hide: 0x9b503b,
  paper: 0xffe6b9,
  fold: 0xf3d39b,
  ink: 0x76513d,
  brass: 0xc4914a,
  aged: 0x986135,
  glow: 0xffdc83,
  cream: 0xf7eccd,
  teal: 0x3f766d,
  deep: 0x183e47,
  green: 0x759d85,
}

/** 信封、帽徽与邮袋均使用同一枚展翼信笺印记。正面默认朝向 −Z。 */
export function postMark(b: Sculpt, x: number, y: number, z: number, r: number, side = -1) {
  const first = b.count
  b.box(parcel.aged, 0, 0, 0, 0.81, 0.513, 0.067, 0.041, 12)
  b.box(metal.sun, 0, 0.018, -0.073, 0.74, 0.451, 0.05, 0.033, 12)
  b.line(
    parcel.aged,
    0.056,
    [
      [-0.734, 0.38, -0.137],
      [0, -0.116, -0.143],
      [0.734, 0.38, -0.137],
    ],
    5
  )
  for (const s of [-1, 1]) {
    b.line(
      parcel.aged,
      0.043,
      [
        [s * 0.708, -0.411, -0.135],
        [s * 0.263, 0.026, -0.136],
      ],
      5
    )
    for (let i = 0; i < 3; i++) {
      const d = 0.32 - i * 0.274
      b.stroke(
        i === 1 ? parcel.brass : metal.sun,
        [
          [s * 0.69, d - 0.18, 0.01, 0.093, 0.076],
          [s * 1.04, d - 0.011, -0.042, 0.116, 0.067],
          [s * (1.68 - i * 0.17), d + 0.196 - i * 0.11, -0.03, 0.024, 0.021],
        ],
        [0, 1, 0],
        6,
        2
      )
    }
  }
  b.transform(first, (p) => {
    p.multiplyScalar(r)
    p.x += x
    p.y += y
    p.z = z - p.z * side
  })
}

/** 蜡印外缘不规则，中央的嵌铜邮徽只有一侧有磨损。 */
export function wax(b: Sculpt, x: number, y: number, z: number, r: number) {
  const first = b.count
  b.grid(23, 5, (u, v) => {
    const a = tau * u
    const radius =
      (0.94 + 0.08 * Math.cos(4 * a) + 0.11 * Math.sin(7 * a + 0.38) + 0.031 * Math.cos(9 * a)) *
      (v < 0.3 ? 0.92 + v * 0.31 : (1 - v) ** 0.32)
    b.v(
      radius * Math.sin(a),
      radius * Math.cos(a),
      -0.31 * v,
      v < 0.4 ? parcel.wine : parcel.red,
      0.95 + 0.16 * Math.sin(a * 4)
    )
  })
  b.line(
    parcel.scarlet,
    0.115,
    Array.from({ length: 25 }, (_, i) => {
      const a = (i / 24) * tau
      return [0.716 * Math.sin(a), 0.716 * Math.cos(a), -0.282] as XYZ
    }),
    6
  )
  postMark(b, 0, -0.008, -0.31, 0.44)
  b.transform(first, (p) => {
    p.multiplyScalar(r)
    p.x += x
    p.y += y
    p.z += z
  })
}

let address: MeshBasicMaterial | undefined
function recipient(root: Group) {
  if (typeof document === 'undefined') return
  if (!address) {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 128
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.font = '600 94px "Kaiti SC", "STKaiti", "Songti SC", "Noto Serif CJK SC", serif'
    ctx.fillStyle = '#653a2b'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('许汐　亲启', 256, 66, 489)
    const map = new CanvasTexture(canvas)
    map.colorSpace = SRGBColorSpace
    map.anisotropy = 4
    address = new MeshBasicMaterial({ map, transparent: true, depthWrite: false })
  }
  const label = new Mesh(new PlaneGeometry(9.46, 2.36), address)
  label.name = '许汐　亲启'
  label.position.set(0, 2.942, -0.341)
  label.rotation.y = Math.PI
  root.add(label)
}

/** 双面纸封。封口朝玩家，另一面有水纹、盖销线与一枚海蚀崖邮票。 */
export function sealedEnvelope(parent: Group) {
  const root = joint(parent, '候潮邮局的信')
  const b = new Sculpt()
  const e = parcel
  b.box(e.fold, 0, 0, 0.06, 10.64, 5.63, 0.18, 0.103, 24)
  b.box(e.paper, 0, 0, -0.047, 10.56, 5.51, 0.116, 0.067, 24)
  for (const s of [-1, 1]) {
    const shade = s > 0 ? 0xb79260 : 0xc9a475
    b.line(
      shade,
      0.043,
      [
        [10.32 * s, -5.27, -0.192],
        [4.15 * s, -1.09, -0.18],
        [1.94 * s, -0.61, -0.19],
      ],
      5
    )
    b.line(
      e.ink,
      0.037,
      [
        [10.29 * s, 5.26, -0.216],
        [0.22 * s, -1.47, -0.222],
        [0, -1.51, -0.224],
      ],
      5
    )
    for (let i = 0; i < 6; i++) {
      const px = s * (1.58 + 1.49 * i)
      b.line(
        i % 2 ? e.teal : e.red,
        0.127,
        [
          [px - 0.11, -5.27, -0.196],
          [px + 0.31, -4.88, -0.187],
        ],
        5
      )
    }
  }
  b.grid(
    16,
    3,
    (u, v) => {
      const x = (u - 0.5) * 20.72
      const y = 5.45 + (Math.abs(x) * 0.637 - 6.97) * v
      b.v(x, y, -0.211 - 0.059 * Math.sin(u * Math.PI) * v, e.paper, 1 - 0.063 * v)
    },
    false,
    true
  )
  b.line(
    0xe4c892,
    0.219,
    [
      [-10.17, 5.36, -0.219],
      [0, -1.41, -0.285],
      [10.17, 5.36, -0.219],
    ],
    6
  )
  wax(b, 0, -0.86, -0.393, 1.73)
  b.box(e.teal, 8.03, 3.43, 0.31, 1.64, 1.36, 0.084, 0.06, 16).oval(
    0xf4c562,
    8.37,
    3.81,
    0.42,
    0.51,
    0.51,
    0.03,
    10,
    6
  )
  b.stroke(
    e.cream,
    [
      [6.56, 2.41, 0.424, 0.21, 0.036],
      [7.81, 3.07, 0.433, 0.34, 0.048],
      [8.78, 2.96, 0.437, 0.14, 0.037],
      [9.26, 2.61, 0.426, 0.21, 0.034],
    ],
    [0, 1, 0],
    6
  )
  for (let i = 0; i < 3; i++) {
    b.line(
      e.ink,
      0.051,
      Array.from(
        { length: 12 },
        (_, k) => [3.72 + k * 0.34, 2.16 + 0.38 * i + 0.19 * Math.sin(k * 0.71 + i), 0.471] as XYZ
      ),
      5
    )
  }
  for (const x of [-7, -4, -1])
    b.line(
      e.ink,
      0.062,
      [
        [x, -0.06, 0.298],
        [x + 2.01, -0.06, 0.296],
      ],
      5
    )
  b.line(
    e.ink,
    0.052,
    [
      [-7.21, -1.83, 0.303],
      [2.67, -1.83, 0.303],
    ],
    5
  )
  b.finish(root, '火漆信封与盖销邮票', cloth)
  recipient(root)
  return root
}
