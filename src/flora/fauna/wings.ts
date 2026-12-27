import * as T from 'three'
import { Sculpt, pigment, type Pigment } from '../../actors/shape'
import { angle, clamp, damp, mix, rng, smooth, TAU, type XZ } from '../../engine/math'
import { HOUSE, LAKE, atHouse, atPier, locations } from '../../world/atlas'
import { height, lakeRadius } from '../../world/terrain'
import type { Bloom } from '../meadow'
import { type Habitat, Specimens, part, pose } from './shared'

type Kind = 'azure' | 'amber' | 'moth'
const dark = 0x18223d
const honey = 0xffc749
const pale = 0xfff8d7
const paper = 0xb7e6fb
const palettes = {
  azure: [0x162346, 0x354da4, 0x22baff, 0x7dfdff, 0x296bd7, 0x17223f, 0x83ceff],
  amber: [0x332332, 0xbf4b1d, 0xff9634, 0xffcf4a, 0xe66a21, 0x301e32, 0xffc452],
  moth: [0x493d57, 0x9683a0, 0xe5dfe6, 0xfff7e1, 0xc0adbd, 0x6a6275, 0xe7dce4],
}

/** 同一翅片用弯曲的前后两个扇区放样。翅脉、波浪形暗边和眼状斑全是顶点色与几何。 */
function butterflyWing(kind: Kind, low: boolean) {
  const b = new Sculpt()
  const colors = palettes[kind]
  const ink = colors[0]
  const forward: XZ[] = [
    [1.24, -1.03],
    [2.67, -2.48],
    [4.38, -3.41],
    [6.26, -4.03],
    [7.35, -4.23],
    [8.02, -4.13],
    [8.44, -3.77],
    [8.53, -3.31],
    [8.72, -2.95],
    [8.54, -2.17],
    [8.48, -1.56],
    [8.26, -1],
    [8.31, -0.34],
    [7.89, 0.23],
    [7.2, 0.62],
    [6.17, 0.91],
    [4.46, 1.09],
    [2.54, 0.8],
    [0.91, 0.54],
  ]
  const rear: XZ[] = [
    [2.59, 0.48],
    [4.47, 0.36],
    [5.87, 0.42],
    [6.87, 1.11],
    [7.16, 1.88],
    [6.88, 2.25],
    [6.91, 2.83],
    [6.33, 3.36],
    [5.92, 3.53],
    [5.55, 4.11],
    [4.57, 4.08],
    [4.05, 4.48],
    [3.91, kind === 'moth' ? 7.84 : 5.54],
    [3.48, 4.72],
    [3.06, 4.21],
    [2.31, 4.14],
    [1.71, 3.53],
    [0.94, 3.25],
    [0.64, 2.28],
    [0.45, 1.24],
  ]
  const relief = (x: number, z: number, front: boolean) =>
    0.057 * x + 0.017 * z + 0.29 * Math.sin(x * 0.67 - 0.19 * z) + (front ? 0 : -0.16)
  function panel(path: XZ[], origin: XZ, front: boolean) {
    for (let i = 0; i < path.length - 1; i++) {
      const left = path[i],
        right = path[i + 1]
      const radial: (readonly [number, Pigment])[] = low
        ? [
            [0, ink],
            [0.51, colors[2]],
            [0.78, colors[3]],
            [0.84, ink],
            [1, colors[5]],
          ]
        : [
            [0, ink],
            [0.19, colors[1]],
            [0.49, colors[2]],
            [0.69, colors[3]],
            [0.79 - 0.052 * (i % 2), colors[4]],
            [0.834, ink],
            [0.96, colors[5]],
            [1, colors[6]],
          ]
      b.grid(
        low ? 2 : 4,
        radial.length - 1,
        (u, _v, k, j) => {
          const [distance, color] = radial[j]
          const x = mix(origin[0], mix(left[0], right[0], u), distance)
          const z = mix(origin[1], mix(left[1], right[1], u), distance)
          const fold = Math.sin(u * Math.PI) * 0.036 * distance
          const stripe = kind === 'moth' ? i % 4 === 0 : i % 3 === 0
          const vein = (!low && k === 0 && stripe && j < 5) || (j === radial.length - 1 && i % 3 === 0)
          b.v(x, relief(x, z, front) + fold, z, vein ? ink : color, front ? 1.17 : 0.96)
        },
        false
      )
    }
  }
  function mark(x: number, z: number, r: number, col: number, front: boolean, stretch = 1) {
    for (const side of [-1, 1]) {
      const mid = b.v(x, relief(x, z, front) + side * 0.091, z, col, 1.15)
      const n = low ? 5 : 8
      for (let j = 0; j < n; j++) {
        const a = (TAU * j) / n
        const px = x + r * Math.cos(a) * stretch,
          pz = z + r * Math.sin(a)
        b.v(px, relief(px, pz, front) + side * 0.08, pz, col)
      }
      for (let j = 0; j < n; j++) b.face(mid, mid + 1 + j, mid + 1 + ((j + 1) % n), side > 0)
    }
  }
  panel(rear, [0.27, 0.44], false)
  panel(forward, [0.23, -0.52], true)
  for (const [x, z, r] of [
    [6.71, -3.39, 0.21],
    [7.24, -3.06, 0.27],
    [7.44, -2.4, 0.22],
    [7.49, -1.58, 0.18],
    [7.14, -0.38, 0.19],
  ])
    mark(x, z, r, kind === 'moth' ? colors[0] : pale, true, 1.23)
  for (const [x, z] of [
    [6.07, 1.64],
    [5.82, 2.43],
    [5.26, 3.11],
    [4.23, 3.58],
    [2.47, 3.49],
  ])
    mark(x, z, 0.155, kind === 'azure' ? honey : pale, false)
  if (kind === 'moth') {
    for (let i = 0; i < 5; i++) mark(5.37 + i * 0.21, -2.36 + Math.sin(i * 0.72) * 0.51, 0.19, 0x89768e, true)
    mark(5.48, -1.69, 0.13, 0xfff9e3, true)
  }
  const center = kind === 'moth' ? 0x655275 : honey
  mark(4.21, 2.14, 0.58, center, false)
  b.oval(ink, 4.21, relief(4.21, 2.14, false), 2.14, 0.35, 0.148, 0.37, 8, 4)
  return b.geometry()
}

function insectBody(low: boolean, moth = false) {
  const b = new Sculpt()
  b.stroke(
    dark,
    [
      [0, 0, -1.23, 0.14],
      [0, 0, -0.52, 0.42],
      [0, 0, 0.28, 0.41],
      [0, 0, 1.73, 0.29],
      [0, -0.09, 2.86, 0.02],
    ],
    [1, 0, 0],
    low ? 5 : 8,
    1
  )
  b.oval(0x152642, 0, 0, -1.35, 0.47, 0.44, 0.49, 9, 5)
  if (moth) {
    b.oval(0xc8bcbb, 0, 0.12, -0.36, 0.63, 0.61, 1.07, 9, 6)
    b.oval(0xebe4d9, 0, 0.16, 0.91, 0.46, 0.39, 0.71, 8, 5)
    b.oval(0x9e8d9f, 0, 0.08, 1.89, 0.34, 0.31, 0.77, 7, 5)
  }
  for (const k of [-1, 1]) {
    if (moth)
      for (let j = 0; j < (low ? 3 : 6); j++) {
        const u = (j + 1) / (low ? 4 : 7)
        const x = k * (0.11 + 0.97 * u),
          z = -1.39 - 1.52 * u,
          y = 0.27 + 0.37 * u
        b.stroke(
          0xe5dcca,
          [
            [x, y, z, 0.055],
            [x + k * 0.47 * Math.sin(u * Math.PI), y + 0.08, z - 0.33, 0.011],
          ],
          [0, 1, 0],
          4,
          1
        )
      }
    b.stroke(
      dark,
      [
        [0.11 * k, 0.27, -1.39, 0.064],
        [0.63 * k, 0.56, -2.29, 0.041],
        [1.08 * k, 0.64, -2.91, 0.032],
      ],
      [0, 1, 0],
      4,
      1
    )
    b.oval(honey, 1.11 * k, 0.64, -2.97, 0.087, 0.089, 0.129, 6, 3)
    if (!low)
      for (let j = 0; j < 3; j++)
        b.line(
          dark,
          0.031,
          [
            [0.12 * k, -0.05, -0.62 + j * 0.44],
            [0.54 * k, -0.31, -0.72 + j * 0.47],
            [0.62 * k, -0.61, -0.87 + j * 0.66],
          ],
          3
        )
  }
  return b.geometry()
}

/** 红蜻蜓的腹节向尾端收窄，末端微微抬起。节环直接画在连续曲面上。 */
function dragonBody(low: boolean) {
  const b = new Sculpt(),
    red = 0xe53e1b
  b.oval(0xee8521, 0, 0, -0.013, 0.51, 0.58, 1.03, low ? 8 : 11, low ? 5 : 6)
  b.oval(0x9a3214, 0, 0.26, -0.04, 0.41, 0.38, 0.72, low ? 6 : 9, 4)
  const tint = new T.Color()
  const n = low ? 6 : 8,
    steps = low ? 14 : 27
  b.grid(
    n,
    steps,
    (u, t, _i, j) => {
      const a = TAU * u,
        z = 0.42 + 6.11 * t
      const section = smooth(0.03, 0.38, t)
      const gap = j % (low ? 2 : 3) === 0
      const close = smooth(0.905, 1, t)
      const r = (0.328 - 0.142 * t - 0.031 * section) * (1 - 0.69 * close) * (gap ? 0.89 : 1)
      const top = Math.cos(a)
      const y = 0.129 + 0.21 * t * t + 0.052 * Math.sin(Math.PI * t * 2)
      tint.copy(pigment(red)).lerp(pigment(0xff9a2c), smooth(0.39, 1, top) * 0.46)
      if (gap || close > 0.62) tint.lerp(pigment(0x661d29), 0.72)
      b.v(r * Math.sin(a), y + top * r, z, tint, 0.93 + 0.17 * top)
    },
    true,
    true
  )
  b.oval(0xd68633, 0, 0.067, -1.15, 0.42, 0.29, 0.48, 8, 4)
  b.oval(0x8e4219, 0, -0.044, -1.43, 0.28, 0.15, 0.23, 7, 3)
  for (const k of [-1, 1]) {
    // 复眼上缘映天空，下半暗青。高光沿头壳弧度分成两个小斑。
    b.grid(low ? 7 : 10, low ? 4 : 6, (u, t) => {
      const a = TAU * u,
        h = (t - 0.5) * Math.PI
      const x = 0.349 * k + 0.381 * Math.sin(a) * Math.cos(h)
      const z = -1.24 + 0.501 * Math.cos(a) * Math.cos(h)
      const face = Math.cos(a) < -0.58 && t > 0.49 && t < 0.84
      tint.copy(pigment(0x0d2734)).lerp(pigment(0x37bab0), t * t)
      if (face) tint.multiplyScalar(0.36)
      b.v(x, 0.193 + 0.444 * Math.sin(h), z, tint)
    })
    b.oval(paper, 0.463 * k, 0.419, -1.61, 0.091, 0.083, 0.086, 6, 3)
    if (!low) {
      b.oval(0xfcffe2, 0.306 * k, 0.453, -1.598, 0.052, 0.04, 0.031, 5, 3)
      b.line(
        0xffc448,
        0.046,
        [
          [0.423 * k, 0.14, -0.692],
          [0.48 * k, 0.21, -0.19],
          [0.439 * k, 0.03, 0.426],
        ],
        4
      )
      b.stroke(
        0x842124,
        [
          [0.066 * k, 0.313, 6.17, 0.063],
          [0.098 * k, 0.353, 6.55, 0.055],
          [0.045 * k, 0.384, 6.74, 0.013],
        ],
        [0, 1, 0],
        4,
        1
      )
    }
    for (let j = 0; j < 3; j++)
      b.stroke(
        dark,
        [
          [0.287 * k, -0.23, -0.59 + j * 0.398, 0.06],
          [0.676 * k, -0.36, -0.79 + j * 0.63, 0.049],
          [0.534 * k, -0.803, -1.13 + j * 0.69, 0.027],
          [0.381 * k, -0.791, -1.212 + j * 0.64, 0.016],
        ],
        [0, 1, 0],
        3,
        1
      )
  }
  return b.geometry()
}

/** 红蜻蜓的薄翼。透明度、琥珀色翅痣和细脉共享一张网格，翅脉严格止于翼缘。 */
function dragonWing(low: boolean) {
  const b = new Sculpt(),
    opacity: number[] = []
  const cord = 0x465964
  function vertex(u: number, t: number, y: number, color: number, alpha: number) {
    const arc = Math.sin(Math.PI * u)
    const half = 0.042 + 0.71 * arc ** 0.66 * (1.09 - 0.31 * u)
    const z = (t - 0.5) * 2 * half + (0.27 - 0.13 * u) * arc
    const up = 0.086 * arc + 0.067 * (0.5 - t) * Math.sin(2.35 * u)
    b.v(8.27 * u, y + up, z, color)
    opacity.push(alpha)
  }
  const span = low ? 11 : 16
  b.grid(
    span,
    low ? 4 : 5,
    (u, t) => {
      const stigma = u > 0.76 && u < 0.91 && t < 0.21
      const root = u < 0.18
      const edge = t === 0 || t === 1
      const tint = stigma ? 0xf9a329 : root ? 0xe8a04a : edge ? cord : t < 0.24 ? 0x66c0ca : paper
      const alpha = stigma ? 0.98 : root ? 0.71 : edge ? 0.72 : t < 0.24 ? 0.46 : 0.184
      vertex(u, t, 0, tint, alpha)
    },
    false,
    true
  )
  if (!low) {
    for (const mid of [0.21, 0.653]) {
      b.grid(
        12,
        1,
        (u, t) => vertex(0.014 + 0.959 * u, mid + 0.078 * Math.sin(Math.PI * u) + t * 0.028, 0.014, cord, 0.81),
        false,
        true
      )
    }
  }
  const ribs = low ? 5 : 9
  for (let i = 1; i <= ribs; i++) {
    const root = (i / (ribs + 1)) * 0.92
    b.grid(
      1,
      3,
      (u, t) => {
        const shift = (0.058 + 0.026 * Math.cos(i)) * t + 0.016 * Math.sin(5.2 * t)
        vertex(root + shift + u * 0.0045, t, 0.013, 0x405b61, 0.71)
      },
      false,
      true
    )
  }
  const g = b.geometry()
  const rgba = new Float32Array(opacity.length * 4)
  for (let i = 0; i < opacity.length; i++) {
    rgba[i * 4] = b.rgb[i * 3]
    rgba[i * 4 + 1] = b.rgb[i * 3 + 1]
    rgba[i * 4 + 2] = b.rgb[i * 3 + 2]
    rgba[i * 4 + 3] = opacity[i]
  }
  g.setAttribute('color', new T.BufferAttribute(rgba, 4))
  return g
}
const wingScale = [new T.Vector3(1, 1, 0.932), new T.Vector3(0.938, 1, 1.141)]

interface Flight {
  type: 'azure' | 'amber'
  home: XZ
  flowers: Bloom[]
  rnd: ReturnType<typeof rng>
  from: T.Vector3
  pos: T.Vector3
  to: Bloom
  size: number
  phase: number
  progress: number
  duration: number
  calm: number
  panic: number
  side: number
  yaw: number
  air: boolean
}

const wingTints: Kind[] = ['azure', 'amber', 'moth']
const zeroBloom: Bloom = { x: 0, y: 0, z: 0, sway: 0 }
const shelters: XZ[] = [
  [1.71, 0.42],
  [-2.08, -1.54],
  [3.91, -13.64],
  [9.77, -9.47],
  [12.35, 2.82],
  [1.67, 11.27],
  [11.79, 16.56],
  [23.41, 26.8],
  [29.21, 9.78],
  [47.34, 8.36],
  [53.8, 9.9],
  [40.73, -3.26],
  [45.84, -9.72],
  [29.07, -19],
  [14.18, -31.6],
  [26.21, -48.3],
  [50.3, -41.41],
  [60.13, -38.9],
  [72.13, 11.4],
  [80.38, 20.78],
]
const midpoints: XZ[] = [
  [28.96, -15.91],
  [34.17, -21.04],
  [39.24, -10.07],
  [42.64, -14.28],
  [32.21, -11.54],
]
const nocturnal = [
  atHouse(1.42, 3.45),
  locations.stall,
  locations.bell,
  atPier(-7.3, -0.64),
  locations.shrineBell,
] as const

/** 低飞、短滑行、停落轮替。目的地来自真实花冠；数米外主动让开玩家的前进方向。 */
export class IslandWings {
  private readonly butterflies: Flight[] = []
  private readonly body: Specimens
  private readonly mothBody: Specimens
  private readonly wings: Record<Kind, Specimens>
  private readonly slender: Specimens
  private readonly glass: Specimens
  private readonly patch: T.Matrix4 = new T.Matrix4()
  private readonly insect = new T.Vector3()
  private readonly dest = new T.Vector3()
  private readonly before = new T.Vector3()
  private readonly displays: Specimens[] = []
  private readonly mothLamps: T.Vector3[] = []
  private readonly gliders = midpoints.map(([x, z]) => ({
    position: new T.Vector3(x, LAKE.y + 0.37, z),
    last: -1,
    heading: 0,
    bank: 0,
    tilt: 0,
  }))

  constructor(private env: Habitat) {
    const cap = shelters.length + nocturnal.length
    this.body = new Specimens(env, '蝴蝶 · 触角', insectBody(env.low), cap)
    this.mothBody = new Specimens(env, '灰月蛾 · 羽状触角', insectBody(env.low, true), nocturnal.length)
    this.wings = Object.fromEntries(
      wingTints.map((kind) => [
        kind,
        new Specimens(
          env,
          { azure: '潮蓝凤蝶', amber: '蜜橙粉蝶', moth: '灰月蛾' }[kind],
          butterflyWing(kind, env.low),
          cap * 2
        ),
      ])
    ) as Record<Kind, Specimens>
    this.slender = new Specimens(env, '湖面 · 红蜻蜓', dragonBody(env.low), midpoints.length)
    this.glass = new Specimens(
      env,
      '湖面 · 蜻蜓薄翼',
      dragonWing(env.low),
      midpoints.length * 4,
      false,
      new T.MeshLambertMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.91,
        depthWrite: false,
        forceSinglePass: true,
        side: T.DoubleSide,
      })
    )
    this.displays.push(this.body, this.mothBody, ...Object.values(this.wings), this.slender, this.glass)
    shelters.forEach((home, i) => {
      if (env.low && i % 2 && i !== 1) return
      const rnd = rng(399161 + i * 627)
      const [x, z] = home
      const pos = new T.Vector3(x, height(x, z) + 0.39, z)
      this.butterflies.push({
        type: i % 3 === 1 ? 'amber' : 'azure',
        home,
        flowers: [],
        rnd,
        from: pos.clone(),
        pos,
        to: zeroBloom,
        size: 0.78 + rnd() * 0.31,
        phase: rnd() * TAU,
        progress: 0,
        duration: 1.9 + rnd(),
        calm: rnd() * 2.2,
        panic: 0,
        side: rnd() < 0.5 ? -1 : 1,
        yaw: rnd() * TAU,
        air: false,
      })
    })
    nocturnal.forEach(([x, z], i) => {
      const h =
        i === 0
          ? HOUSE.y + 2.03
          : i === 1
            ? height(x, z) + 1.86
            : i === 2
              ? height(x, z) + 2.36
              : i === 3
                ? 1.67
                : height(x, z) + 1.76
      this.mothLamps.push(new T.Vector3(x + (i === 1 ? 1.8 : 0), h, z + (i === 1 ? 1.68 : 0)))
    })
    this.bind([])
  }

  bind(blooms: readonly Bloom[]) {
    for (const [i, b] of this.butterflies.entries()) {
      const [x, z] = b.home
      const options: Bloom[] = []
      for (const h of blooms) {
        const d = (x - h.x) ** 2 + (z - h.z) ** 2
        if (d > 9.77 || h.y - height(h.x, h.z) < 0.225 || this.env.collision?.inside(h.x, h.y, h.z, 0.14)) continue
        options.push(h)
      }
      options.sort((a, c) => (a.x - x) ** 2 + (a.z - z) ** 2 - ((c.x - x) ** 2 + (c.z - z) ** 2))
      b.flowers = options.slice(0, 43)
      if (!b.flowers.length) b.flowers.push({ x, y: height(x, z) + 0.41, z, sway: 0 })
      b.to = b.flowers[0]
      b.pos.set(b.to.x, b.to.y + 0.006, b.to.z)
      b.from.copy(b.pos)
      if (i % 3 === 0) {
        b.from.x -= 0.54
        b.from.y += 0.49
        b.from.z += 0.43
        b.air = true
        b.progress = 0.27
      }
    }
  }

  private draw(
    kind: Kind,
    position: T.Vector3,
    heading: number,
    inclination: number,
    lean: number,
    scale: number,
    spread: number
  ) {
    if (scale < 0.08 || !this.env.visible(position, this.env.low ? 9.8 : 14, 0.25)) return
    const body = pose(this.patch, position, heading, inclination, lean, scale)
    if (kind === 'moth') this.mothBody.push(body)
    else this.body.push(body)
    this.wings[kind].push(part(body, 0.141, 0, -0.21, 0, 0, spread))
    this.wings[kind].push(part(body, -0.141, 0, -0.21, 0, 0, Math.PI - spread))
  }

  /** 用同一条上拱弧线预探树干、柜台和屋墙。只有转场时计算，不给每帧增加射线。 */
  private passable(b: Flight, to: Bloom, panic: boolean) {
    const walls = this.env.collision
    if (!walls) return true
    const n = Math.max(12, Math.ceil(Math.hypot(to.x - b.pos.x, to.z - b.pos.z) / 0.145))
    for (let j = 1; j < n; j++) {
      const u = j / n,
        progress = smooth(0, 1, u)
      const arch = Math.sin(Math.PI * u),
        swing = b.side * arch * 0.38
      const x = mix(b.pos.x, to.x, progress) + swing * Math.cos(b.phase)
      const z = mix(b.pos.z, to.z, progress) + swing * Math.sin(b.phase)
      const y =
        mix(b.pos.y, to.y, progress) +
        arch * ((panic ? 1.21 : 0.71) + Math.sin(progress * TAU * 1.73 + b.phase) * 0.146)
      if (walls.inside(x, y, z, 0.144 + 0.17 * arch)) return false
    }
    return true
  }

  private hop(b: Flight, panic: boolean) {
    b.air = true
    b.from.copy(b.pos)
    b.progress = 0
    b.duration = panic ? 0.84 + b.rnd() * 0.47 : 1.41 + b.rnd() * 1.41
    b.side = b.rnd() < 0.5 ? -1 : 1
    if (panic) b.panic = 2.86
    let best = -Infinity
    const previous = b.to
    const focus = this.env.focus
    for (const point of b.flowers) {
      const d = Math.hypot(point.x - b.pos.x, point.z - b.pos.z)
      const gap = Math.min(3.84, Math.hypot(point.x - focus.x, point.z - focus.z))
      const weight = b.rnd() * 0.81 + Math.min(d, 1.81) * 0.44 + gap * (panic ? 0.57 : 0.063)
      if (weight > best && point !== previous && this.passable(b, point, panic)) {
        best = weight
        b.to = point
      }
    }
    if (!Number.isFinite(best) && b.flowers.length >= 2) {
      b.to = previous
      b.duration = 0.92 + b.rnd() * 0.39
    } else if (!Number.isFinite(best)) {
      const [hx, hz] = b.home,
        a = b.rnd() * TAU
      const x = hx + 0.52 * Math.sin(a),
        z = hz + 0.57 * Math.cos(a)
      b.to = { x, y: height(x, z) + 0.54, z, sway: 0 }
    }
  }

  private move(b: Flight, t: number, dt: number, day: number): void {
    const f = this.env.focus
    if ((f.x - b.home[0]) ** 2 + (f.z - b.home[1]) ** 2 > 18 * 18) return
    const target = b.to
    const u = Math.sin(t * 1.83 + target.x * 0.93 + target.z * 0.38)
    const w = Math.sin(t * 3.59 + target.x * 1.34 + target.y * 0.4 + target.z * 1.42)
    this.dest.set(
      target.x + target.sway * (-0.44 - 0.49 * u - 0.18 * w),
      target.y + 0.007 - target.sway * 0.062 * Math.abs(u),
      target.z + target.sway * (0.19 * w + 0.23 * u)
    )
    b.panic = Math.max(0, b.panic - dt)
    const dd = Math.hypot(f.x - b.pos.x, f.z - b.pos.z)
    const scatter =
      dd < 1.39 + this.env.speed * 0.077 &&
      Math.abs(f.y - b.pos.y) < 1.48 &&
      (b.panic <= 0 || (dd < 0.82 && b.panic < 1.92))
    if (scatter || (!b.air && b.calm <= 0)) {
      this.hop(b, scatter)
      return this.move(b, t, 0, day)
    }
    this.before.copy(b.pos)
    let spread = 0.93 + 0.37 * Math.sin(t * 2.81 + b.phase)
    let tilt = 0.021,
      roll = 0.03 * Math.sin(t * 2.5)
    if (b.air) {
      b.progress = Math.min(1, b.progress + dt / b.duration)
      const a = smooth(0, 1, b.progress)
      const heightMask = Math.sin(Math.PI * b.progress)
      const vertical = (b.panic > 0 ? 1.21 : 0.71) + Math.sin(a * TAU * 1.73 + b.phase) * 0.146
      const swing = b.side * heightMask * (0.38 + 0.14 * Math.sin(t * 3.17 + b.phase))
      b.pos.lerpVectors(b.from, this.dest, a)
      b.pos.x += swing * Math.cos(b.phase)
      b.pos.z += swing * Math.sin(b.phase)
      b.pos.y += heightMask * vertical
      const floor = height(b.pos.x, b.pos.z)
      b.pos.y = Math.max(b.pos.y, floor + 0.12 + heightMask * 0.36)
      // 散开后玩家可能继续追来。低飞时借风掠过头顶，不停在脚下的花上。
      const lane = Math.hypot(b.pos.x - f.x, b.pos.z - f.z)
      if (lane < 1.07) {
        const rise = smooth(1.07, 0.31, lane) * smooth(0, 0.15, b.progress)
        b.pos.y += Math.max(0, f.y + 1.89 - b.pos.y) * rise
      }
      if (this.env.collision?.inside(b.pos.x, b.pos.y, b.pos.z, 0.051)) {
        b.pos.copy(this.before)
        this.hop(b, true)
      }
      const dx = b.pos.x - this.before.x,
        dz = b.pos.z - this.before.z
      if (dx * dx + dz * dz > 1e-10) b.yaw += angle(Math.atan2(dx, -dz) - b.yaw) * clamp(dt * 10.4)
      spread = 0.39 + 0.87 * Math.sin(t * TAU * (b.panic > 0 ? 9.31 : 6.72) + b.phase) + 0.13 * Math.sin(t * 9.17)
      tilt = 0.22 * Math.cos(Math.PI * b.progress)
      roll = 0.31 * Math.sin(t * 3.44 + b.phase) * heightMask
      if (b.progress >= 1) {
        if (lane < 1.08) this.hop(b, true)
        else {
          b.air = false
          b.calm = 1.82 + b.rnd() * 3.43
        }
      }
    } else {
      b.calm -= dt
      b.pos.copy(this.dest)
    }
    const size = b.size * day * smooth(this.env.low ? 10 : 14, this.env.low ? 7.3 : 10.4, b.pos.distanceTo(f))
    this.draw(b.type, b.pos, b.yaw, tilt, roll, size, spread)
  }

  private moths(t: number, night: number) {
    const strength = smooth(0.55, 0.93, night)
    if (strength < 0.03) return
    for (let i = 0; i < this.mothLamps.length; i++) {
      const lamp = this.mothLamps[i]
      if (lamp.distanceToSquared(this.env.focus) > 14 * 14) continue
      const scale = strength * smooth(-0.04, 0.47, Math.sin(0.61 * t + i * 2.36)) * (0.77 + 0.07 * i)
      if (scale < 0.061) continue
      const a = t * 3.41 + i * 2.41
      this.insect.copy(lamp)
      this.insect.x += 0.37 * Math.cos(a) + 0.11 * Math.sin(t * 7.7)
      this.insect.z += 0.28 * Math.sin(a)
      this.insect.y += 0.48 * Math.sin(t * 2.75 + i) + 0.09 * Math.sin(t * 4.54)
      this.draw(
        'moth',
        this.insect,
        -a + 0.91,
        0.17 * Math.cos(a),
        0.21 * Math.sin(a),
        scale,
        0.23 + 0.91 * Math.sin(52.4 * t + i)
      )
    }
  }

  private dragonflies(t: number, dt: number, day: number) {
    if (day < 0.02 || lakeRadius(this.env.focus.x, this.env.focus.z) > 3.1) return
    for (let i = 0; i < this.gliders.length; i++) {
      if (this.env.low && i % 2 === 1) continue
      const flight = this.gliders[i],
        p = flight.position,
        [x, z] = midpoints[i]
      const prevX = p.x,
        prevY = p.y,
        prevZ = p.z
      const a = t * 0.49 + i * 1.98
      const dart = smooth(0.04, 0.79, Math.sin(t * 1.45 + i * 6.41))
      const run = Math.sin(a * 1.81) * 0.67 + 1.24 * dart
      p.set(
        x + Math.sin(a) * run,
        LAKE.y + 0.39 + 0.12 * Math.sin(t * 4.23 + i) + 0.16 * dart,
        z + Math.cos(a) * run * 0.82
      )
      const r = lakeRadius(p.x, p.z)
      if (r > 0.93) {
        p.x = mix(LAKE.x, p.x, 0.92 / r)
        p.z = mix(LAKE.z, p.z, 0.92 / r)
      }
      const d = p.distanceTo(this.env.focus)
      p.y += smooth(2.07, 0.2, d) * 0.72
      const lane = Math.hypot(p.x - this.env.focus.x, p.z - this.env.focus.z)
      p.y += Math.max(0, this.env.focus.y + 1.85 - p.y) * smooth(1.15, 0.22, lane)
      // 悬停时允许短暂倒飞，掠湖转向时让头胸追上航向并自然向弯内倾斜。
      if (flight.last < 0 || t - flight.last > 0.25 || t < flight.last) {
        flight.heading = Math.PI - a + 0.59 * dart
        flight.tilt = flight.bank = 0
      } else if (dt > 0) {
        const vx = (p.x - prevX) / dt,
          vz = (p.z - prevZ) / dt
        const speed = Math.hypot(vx, vz)
        const delta = angle(Math.atan2(vx, -vz) - flight.heading) * smooth(0.28, 0.92, speed)
        const turn = clamp(delta, -0.57, 0.57)
        flight.heading += turn * (1 - Math.exp(-dt * 11.4))
        flight.bank = damp(flight.bank, -turn * 0.69, 10.5, dt)
        flight.tilt = damp(flight.tilt, clamp(((p.y - prevY) / dt) * 0.25, -0.19, 0.25), 7.3, dt)
      }
      flight.last = t
      if (!this.env.visible(p, this.env.low ? 9 : 15, 0.29)) continue
      const size = day * smooth(14.5, 10, d)
      if (size < 0.04) continue
      const body = pose(
        this.patch,
        p,
        flight.heading,
        0.028 + flight.tilt + 0.049 * dart,
        flight.bank + 0.064 * Math.cos(a),
        size
      )
      this.slender.push(body)
      for (const side of [-1, 1])
        for (let q = 0; q < 2; q++) {
          const lift = 0.12 + 0.34 * Math.sin(93.7 * t + q * 2.78 + i)
          this.glass.push(
            part(
              body,
              0.27 * side,
              0.36,
              q * 0.819 - 0.44,
              0,
              (0.19 - q * 0.61) * side,
              side === 1 ? lift : Math.PI - lift
            ).scale(wingScale[q])
          )
        }
    }
  }

  update(time: number, dt: number, night: number) {
    for (const pool of this.displays) pool.clear()
    const day = smooth(0.74, 0.26, night)
    if (day > 0.035) for (const b of this.butterflies) this.move(b, time, dt, day)
    this.moths(time, night)
    this.dragonflies(time, dt, day)
    for (const pool of this.displays) pool.submit()
  }
}
