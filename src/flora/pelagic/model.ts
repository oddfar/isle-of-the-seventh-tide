import * as T from 'three'
import { Sculpt, cubic, pigment } from '../../actors/shape'
import { TAU, clamp, mix, smooth } from '../../engine/math'

const ink = 0x10243b,
  eye = 0x081321,
  bone = 0xfff8dc
const dolphin = [
  [-1.244, 0.006, 0.009, -0.065],
  [-1.226, 0.042, 0.032, -0.059],
  [-1.144, 0.071, 0.047, -0.053],
  [-1.034, 0.092, 0.059, -0.049],
  [-0.985, 0.126, 0.092, -0.037],
  [-0.941, 0.149, 0.143, -0.007],
  [-0.887, 0.176, 0.186, 0.018],
  [-0.804, 0.199, 0.219, 0.026],
  [-0.672, 0.229, 0.25, 0.022],
  [-0.497, 0.254, 0.266, 0.018],
  [-0.311, 0.271, 0.286, 0.012],
  [-0.106, 0.266, 0.278, 0.008],
  [0.088, 0.254, 0.254, 0.007],
  [0.272, 0.219, 0.217, 0.002],
  [0.476, 0.153, 0.163, -0.017],
  [0.627, 0.096, 0.117, -0.038],
  [0.777, 0.064, 0.089, -0.043],
  [0.938, 0.049, 0.072, -0.038],
  [1.046, 0.078, 0.052, -0.026],
  [1.092, 0.056, 0.031, -0.018],
  [1.117, 0.002, 0.001, -0.016],
]
const whale = [
  [-1.245, 0.012, 0.007, -0.021],
  [-1.201, 0.082, 0.057, -0.026],
  [-1.062, 0.129, 0.124, -0.026],
  [-0.93, 0.162, 0.151, -0.016],
  [-0.766, 0.186, 0.168, -0.004],
  [-0.618, 0.209, 0.191, 0.006],
  [-0.484, 0.224, 0.222, 0.012],
  [-0.255, 0.238, 0.238, 0.009],
  [-0.02, 0.244, 0.237, 0.004],
  [0.177, 0.221, 0.209, 0.002],
  [0.329, 0.181, 0.177, 0.012],
  [0.52, 0.131, 0.147, 0.002],
  [0.683, 0.092, 0.108, -0.023],
  [0.841, 0.057, 0.086, -0.041],
  [0.977, 0.045, 0.063, -0.052],
  [1.051, 0.051, 0.041, -0.044],
  [1.089, 0.03, 0.021, -0.026],
  [1.101, 0.001, 0.002, -0.017],
]
const sky = 0x71b6d2
const fins = 0x2d5872
const deep = 0x24465f

/** 一条曲线同时约束背腹和两侧的放样截面。海豚额隆与细喙分开，鲸头平阔，腹下有喉褶。 */
function fuselage(b: Sculpt, large: boolean, low: boolean) {
  const shape = large ? whale : dolphin
  const tone = new T.Color(),
    light = new T.Color(),
    ivory = pigment(0xfaf2d8)
  const n = low ? 18 : large ? 32 : 34
  const m = low ? 33 : large ? 52 : 63
  b.grid(
    n,
    m,
    (u, t) => {
      const a = TAU * u,
        h = Math.cos(a),
        q = Math.sin(a)
      const z = cubic(shape, t, 0)
      const w = Math.max(0.001, cubic(shape, t, 1))
      const y = cubic(shape, t, 3) + h * Math.max(0.001, cubic(shape, t, 2))
      if (large) {
        const throat = smooth(0.19, -0.38, z) * smooth(0.17, -0.37, h)
        const striations = (0.5 + 0.5 * Math.cos(a * 15.3)) ** 1.7
        const freckles = smooth(0.67, 0.915, Math.cos(14 * a + z * 2.7) * Math.sin(43.1 * z + a * 1.67))
        tone
          .copy(pigment(0x293d53))
          .lerp(pigment(0x344c65), h * 0.51 + 0.48)
          .lerp(pigment(0x899daa), 0.34 * freckles)
          .lerp(pigment(0xd0dacb), throat)
        b.v(
          q * w * (1 - 0.07 * h),
          y - 0.0036 * throat * striations,
          z,
          tone,
          0.97 + 0.037 * Math.sin(t * 32.43 + u * 24.13) - 0.19 * throat * striations
        )
      } else {
        const pale = smooth(-0.32, -0.57, h + 0.064 * Math.cos(5.1 * z))
        const half = smooth(-0.11, 0.064, h - 0.18 + 0.32 * Math.cos(z * 5.2 + 0.22))
        const wave = smooth(0.31, 0.59, h + 0.175 * Math.cos(6.7 * z - 0.71))
        const blaze = smooth(0.11, -0.37, z) * smooth(-1.04, -0.76, z) * smooth(-0.53, -0.22, h)
        tone.copy(pigment(sky)).lerp(pigment(0xa6d7da), 0.36 + 0.2 * Math.sin(3.21 * z))
        light.copy(pigment(0xf2bb67)).lerp(pigment(0xffe5a5), smooth(0.27, -0.32, h))
        tone.lerp(light, blaze * 0.91).lerp(pigment(0x408099), 0.14 * half)
        tone.lerp(pigment(fins), wave).lerp(pigment(0x1d3d5b), smooth(0.68, 0.92, h))
        tone.lerp(ivory, pale)
        if (z < -0.996) {
          const bill = smooth(-0.34, 0.04, h)
          light.copy(ivory).lerp(pigment(0x346080), bill)
          tone.lerp(light, smooth(-0.996, -1.082, z))
        }
        b.v(q * w, y, z, tone, 0.94 + 0.061 * h + 0.065 * pale)
      }
    },
    true,
    true
  )
}

/** 镰形背鳍的根部和鳍尖都有厚度，外缘留一道受光的浅色。 */
function dorsal(b: Sculpt, large: boolean, low: boolean) {
  const rows = large
    ? [
        [0.128, 0.044, 0.162, 0.314],
        [0.18, 0.032, 0.136, 0.342],
        [0.208, 0.024, 0.077, 0.374],
        [0.249, 0.009, 0.031, 0.416],
        [0.257, 0.003, 0.009, 0.457],
      ]
    : [
        [0.163, 0.067, 0.202, 0.069],
        [0.228, 0.048, 0.172, 0.074],
        [0.279, 0.044, 0.103, 0.071],
        [0.339, 0.03, 0.063, 0.078],
        [0.399, 0.021, 0.047, 0.114],
        [0.456, 0.01, 0.025, 0.173],
        [0.48, 0.005, 0.012, 0.213],
        [0.481, 0.001, 0.002, 0.237],
      ]
  const color = new T.Color()
  b.grid(low ? 7 : 13, low ? 7 : 15, (u, t) => {
    const y = cubic(rows, t, 0)
    const x = Math.sin(u * TAU) * Math.max(0.0005, cubic(rows, t, 1))
    const z = cubic(rows, t, 3) + Math.cos(u * TAU) * Math.max(0.0005, cubic(rows, t, 2))
    color.copy(pigment(large ? 0x2e475e : deep)).lerp(pigment(large ? 0x547b8a : 0x52859b), smooth(0.82, 1, t) * 0.68)
    b.v(x, y, z, color, 0.82 + 0.19 * t + 0.12 * Math.sin(TAU * u))
  })
}

/** 横向的尾鳍有中央缺口，弓形前缘与薄后缘从同一组控制点生成。 */
function sweepFin(b: Sculpt, side: number, rows: number[][], low: boolean, large: boolean, tail: boolean) {
  const color = new T.Color()
  const n = low ? 7 : large && tail ? 24 : 11
  b.grid(
    n,
    low ? 8 : large && tail ? 26 : 15,
    (u, t) => {
      const a = TAU * u,
        h = Math.cos(a),
        v = Math.sin(a)
      const x = cubic(rows, t, 0)
      const y = cubic(rows, t, 1) + (1 - 0.35 * v) * Math.max(0.001, cubic(rows, t, 3)) * h
      const fray = large && tail && v > 0.68 ? 0.0049 * Math.sin(t * 46.2 + side) : 0
      const z = cubic(rows, t, 2) + Math.max(0.001, cubic(rows, t, 4)) * v + fray
      const trim = smooth(0.81, 1, t) + 0.34 * smooth(0.72, 0.99, Math.abs(v))
      const fleck = 0.5 + 0.46 * Math.cos(v * 9.76 + t * 12.23) * Math.sin(t * 21.48 + v * 5.4)
      const map = smooth(0.08, 0.31, t) * smooth(1, 0.82, t) * smooth(0.88, 0.54, Math.abs(v) + fleck * 0.22)
      const pale = large
        ? tail
          ? smooth(0.14, -0.61, h) * (0.19 + 0.76 * map) * (0.67 + 0.33 * fleck)
          : smooth(0.11, 0.71, t) + 0.64 * smooth(0.34, -0.32, h)
        : smooth(0.07, -0.81, h) * 0.52
      color.copy(pigment(large ? 0x304a5e : deep)).lerp(pigment(large ? 0xb7d3ce : 0x8bc4ce), clamp(pale))
      if (large && tail) color.lerp(pigment(0x1d344c), 0.46 * trim)
      else color.lerp(pigment(large ? bone : 0x7bb6c5), 0.44 * trim)
      b.v(x * side, y, z, color, 0.88 + 0.17 * h + 0.05 * t)
    },
    true,
    side < 0
  )
}

function section(shape: number[][], z: number) {
  let a = 0,
    b = 1
  for (let i = 0; i < 16; ++i) {
    const c = (a + b) * 0.5
    if (cubic(shape, c, 0) < z) a = c
    else b = c
  }
  return (a + b) * 0.5
}

function face(b: Sculpt, side: number, low: boolean) {
  const s = side
  // 从下颚向外弯起的一条口裂，沿着脸颊过渡至眼后。
  b.stroke(
    ink,
    [
      [0.007 * s, -0.067, -1.244, 0.003],
      [0.044 * s, -0.064, -1.224, 0.004],
      [0.072 * s, -0.064, -1.142, 0.004],
      [0.093 * s, -0.063, -1.036, 0.005],
      [0.124 * s, -0.053, -0.986, 0.005],
      [0.159 * s, -0.049, -0.918, 0.005],
      [0.181 * s, -0.029, -0.861, 0.005],
      [0.191 * s, -0.011, -0.834, 0.001],
    ],
    [0, 1, 0],
    low ? 4 : 6,
    2
  )
  // 眼线顺着额隆曲面掠过耳后，横向宽度随面颊弧度收窄。
  const shadow = new T.Color()
  b.grid(
    low ? 12 : 26,
    low ? 3 : 6,
    (u, v) => {
      const z = -0.951 + 0.688 * u
      const t = section(dolphin, z)
      const span = 0.023 * Math.sin(Math.PI * u) ** 0.67
      const y = 0.029 + 0.034 * Math.sin(u * Math.PI * 1.14) - 0.026 * Math.cos(4.46 * u) + span * (v - 0.5) * 2
      const q = (y - cubic(dolphin, t, 3)) / cubic(dolphin, t, 2)
      const x = Math.sqrt(1 - q * q) * cubic(dolphin, t, 1)
      shadow.copy(pigment(ink)).lerp(pigment(0x8e866f), smooth(0.26, 0.86, u))
      b.v((x + 0.0016) * s, y, z, shadow, 0.84 + 0.29 * v)
    },
    false,
    s > 0
  )
  b.oval(0x142232, 0.209 * s, 0.031, -0.776, 0.019, 0.027, 0.032, low ? 7 : 12, low ? 4 : 7)
  b.oval(0x744b35, 0.217 * s, 0.029, -0.782, 0.014, 0.021, 0.023, low ? 6 : 11, low ? 4 : 7)
  b.oval(eye, 0.222 * s, 0.034, -0.787, 0.013, 0.018, 0.019, 9, 6)
  b.oval(0xfffff2, 0.234 * s, 0.042, -0.792, 0.0046, 0.0062, 0.0061, 7, 4)
  if (!low) {
    b.oval(0x93d9ed, 0.234 * s, 0.024, -0.784, 0.0028, 0.0031, 0.0033, 5, 3)
    for (let i = 0; i < 4; i++) {
      const z = -0.548 + 0.048 * i,
        t = section(dolphin, z),
        y = 0.142 + 0.015 * Math.sin(i * 2.7)
      const q = (y - cubic(dolphin, t, 3)) / cubic(dolphin, t, 2)
      const x = Math.sqrt(1 - q * q) * cubic(dolphin, t, 1)
      b.oval(0xf7eed4, s * x, y, z, 0.007, 0.007, 0.012, 6, 3)
    }
  }
}

function trimWhale(b: Sculpt, s: number, low: boolean) {
  b.stroke(
    0x192a3b,
    [
      [0.004 * s, -0.025, -1.244, 0.004],
      [0.079 * s, -0.017, -1.195, 0.006],
      [0.131 * s, -0.021, -1.062, 0.006],
      [0.163 * s, -0.001, -0.934, 0.006],
      [0.189 * s, 0.001, -0.785, 0.007],
      [0.206 * s, -0.037, -0.601, 0.009],
      [0.22 * s, -0.042, -0.498, 0.003],
    ],
    [0, 1, 0],
    5,
    2
  )
  b.oval(eye, 0.211 * s, -0.009, -0.596, 0.011, 0.014, 0.017, 9, 5)
  b.oval(bone, 0.221 * s, -0.006, -0.604, 0.003, 0.003, 0.003, 6, 3)
  for (let i = 0; i < 7; i++) {
    const t = i * 0.036 + 0.04,
      a = 0.51 + Math.sin(i * 1.94) * 0.31
    const x = Math.sin(a) * cubic(whale, t, 1),
      y = cubic(whale, t, 3) + Math.cos(a) * cubic(whale, t, 2)
    b.oval(i % 3 === 0 ? 0x75889a : 0x3e5363, x * s, y, cubic(whale, t, 0), 0.014, 0.011, 0.018, low ? 4 : 7, 4)
  }
}

const pectoral = [
  [0.154, -0.118, -0.545, 0.043, 0.125],
  [0.261, -0.157, -0.497, 0.044, 0.111],
  [0.343, -0.193, -0.416, 0.032, 0.096],
  [0.43, -0.221, -0.326, 0.023, 0.071],
  [0.504, -0.235, -0.247, 0.018, 0.052],
  [0.574, -0.252, -0.155, 0.009, 0.032],
  [0.603, -0.265, -0.091, 0.002, 0.004],
]
const longFin = [
  [0.151, -0.067, -0.494, 0.041, 0.108],
  [0.262, -0.143, -0.412, 0.039, 0.096],
  [0.436, -0.222, -0.293, 0.027, 0.093],
  [0.557, -0.281, -0.149, 0.021, 0.081],
  [0.689, -0.311, 0.011, 0.014, 0.061],
  [0.804, -0.307, 0.109, 0.009, 0.027],
  [0.872, -0.299, 0.174, 0.001, 0.003],
]
const tail = [
  [0, -0.013, 1.063, 0.044, 0.087],
  [0.084, -0.016, 1.081, 0.039, 0.116],
  [0.172, -0.021, 1.115, 0.032, 0.096],
  [0.256, -0.026, 1.165, 0.026, 0.067],
  [0.332, -0.042, 1.223, 0.012, 0.042],
  [0.386, -0.055, 1.281, 0.002, 0.003],
]
const whaleTail = [
  [0, -0.041, 1.072, 0.043, 0.061],
  [0.123, -0.042, 1.077, 0.036, 0.142],
  [0.196, -0.052, 1.099, 0.028, 0.147],
  [0.286, -0.041, 1.137, 0.023, 0.131],
  [0.376, -0.032, 1.191, 0.019, 0.085],
  [0.479, -0.007, 1.249, 0.011, 0.053],
  [0.521, 0.014, 1.297, 0.003, 0.003],
]
const spine = [0, 0.185, 0.411, 0.656, 0.879, 1.021]

/** 胸部保持稳定，脊椎的相位向后传到尾柄，尾叶在最后一个关节压水。 */
export function cetaceanSkin(large: boolean, low: boolean) {
  const b = new Sculpt()
  fuselage(b, large, low)
  dorsal(b, large, low)
  const rows = large ? whale : dolphin,
    z = large ? -0.446 : -0.612,
    t = section(rows, z)
  const blower = [0, cubic(rows, t, 2) + cubic(rows, t, 3), z]
  const fins: { first: number; end: number; bone: number }[] = []
  for (let s = -1; s <= 1; s += 2) {
    if (large) trimWhale(b, s, low)
    else face(b, s, low)
    const first = b.count
    sweepFin(b, s, large ? longFin : pectoral, low, large, false)
    fins.push({ first, end: b.count, bone: s < 0 ? 6 : 7 })
    sweepFin(b, s, large ? whaleTail : tail, low, large, true)
    if (large) b.oval(0x192837, 0.022 * s, blower[1] - 0.001, blower[2], 0.013, 0.005, 0.038, 7, 4)
  }
  if (!large) b.oval(0x193446, 0, blower[1] - 0.001, blower[2], 0.042, 0.006, 0.024, 10, 5)
  const ids = new Uint16Array(b.count * 4),
    weights = new Float32Array(b.count * 4)
  for (let i = 0; i < b.count; i++) {
    const z = b.xyz[i * 3 + 2],
      x = Math.abs(b.xyz[i * 3])
    if (z < 0.009 || (z < 0.56 && x > 0.281)) {
      ids[i * 4] = 0
      weights[i * 4] = 1
    } else {
      let j = 0
      while (j < spine.length - 2 && z > spine[j + 1]) j++
      const w = smooth(spine[j], spine[j + 1], z)
      ids[i * 4] = j
      ids[i * 4 + 1] = j + 1
      weights[i * 4] = 1 - w
      weights[i * 4 + 1] = w
    }
  }
  for (const fin of fins)
    for (let i = fin.first; i < fin.end; i++) {
      const w = smooth(0.163, 0.341, Math.abs(b.xyz[i * 3]))
      ids[4 * i] = 0
      ids[4 * i + 1] = fin.bone
      weights[4 * i] = 1 - w
      weights[4 * i + 1] = w
    }
  const geometry = b.geometry()
  geometry.setAttribute('skinIndex', new T.Uint16BufferAttribute(ids, 4))
  geometry.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
  return geometry
}

const dorsalMark = [-0.984, -0.63, -0.26, 0.14, 0.548, 0.87, 1.057]
const upperDolphin = [0.055, 0.282, 0.312, 0.386, 0.134, 0.048, 0.014]
const upperWhale = [0.12, 0.191, 0.248, 0.232, 0.149, 0.047, 0.002]
const anchors = [0, 0, 0, 1, 3, 4, 5]

export class Cetacean {
  readonly mesh: T.SkinnedMesh<T.BufferGeometry, T.MeshPhongMaterial>
  private readonly skeleton: T.Bone[] = []
  readonly breathing = new T.Vector3()
  readonly markers = Array.from({ length: dorsalMark.length + 2 }, () => new T.Vector3())
  readonly fluke = new T.Vector3()
  readonly length: number
  private readonly color: T.Color
  readonly cross: {
    center: T.Vector3
    right: T.Vector3
    up: T.Vector3
    z: number
    x: number
    y: number
    base: number
  }[]
  private readonly target = new T.Vector3()

  constructor(
    g: T.BufferGeometry,
    readonly large: boolean,
    readonly size: number,
    variation: number
  ) {
    const m = new T.MeshPhongMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      specular: large ? 0x38536a : 0x638d9d,
      shininess: large ? 29 : 61,
    })
    this.color = new T.Color(variation === 1 ? 0xc0e1fc : variation === 2 ? 0xfff2d6 : 0xffffff)
    m.color.copy(this.color)
    this.mesh = new T.SkinnedMesh(g, m)
    this.mesh.name = large ? '北辰 · 座头鲸' : ['逐浪 · 金斑海豚', '逐浪 · 蓝脊海豚', '逐浪 · 幼豚'][variation]
    for (let i = 0; i < spine.length; i++) {
      const bone = new T.Bone()
      bone.name = ['胸鳍', '腰椎', '脊背', '尾椎', '尾柄', '尾叶'][i]
      bone.position.z = i ? spine[i] - spine[i - 1] : 0
      if (i) this.skeleton[i - 1].add(bone)
      else this.mesh.add(bone)
      this.skeleton.push(bone)
    }
    for (const side of [-1, 1]) {
      const joint = new T.Bone()
      joint.name = side < 0 ? '左胸鳍' : '右胸鳍'
      const [x, y, z] = large ? longFin[0] : pectoral[0]
      joint.position.set(side * x, y, z)
      this.skeleton[0].add(joint)
      this.skeleton.push(joint)
    }
    this.mesh.bind(new T.Skeleton(this.skeleton))
    this.mesh.scale.setScalar(size)
    this.mesh.frustumCulled = false
    this.mesh.visible = false
    this.length = size * 2.51
    const rows = large ? whale : dolphin
    this.cross = rows.map(([z, x, y, base]) => ({
      center: new T.Vector3(),
      right: new T.Vector3(),
      up: new T.Vector3(),
      z,
      x,
      y,
      base,
    }))
  }

  /** 用与蒙皮相同的双骨权重还原切面中心和两根轴，水线会随尾椎一起弯折。 */
  private carried(p: T.Vector3, x: number, y: number, z: number) {
    const chain = this.skeleton
    let j = 0
    while (j < spine.length - 2 && z > spine[j + 1]) j++
    p.set(x, y, z - spine[j]).applyMatrix4(chain[j].matrixWorld)
    if (z > 0.009) {
      this.target.set(x, y, z - spine[j + 1]).applyMatrix4(chain[j + 1].matrixWorld)
      p.lerp(this.target, smooth(spine[j], spine[j + 1], z))
    }
    return p
  }

  update(
    spot: T.Vector3,
    yaw: number,
    pitch: number,
    bank: number,
    phase: number,
    swim: number,
    arch: number,
    bend: number,
    night: number
  ) {
    const a = this.skeleton
    this.mesh.position.copy(spot)
    this.mesh.rotation.set(pitch, -yaw, bank, 'YXZ')
    for (let i = 1; i < spine.length; i++) {
      const w = i / 5,
        k = i === 5 ? 0.31 : 0.057 + 0.133 * w
      const press = Math.sin(phase - w * 2.24) * swim * k
      const flex = i === 5 ? arch * 0.12 : arch * (0.102 + 0.13 * Math.cos((w - 0.41) * 2.1))
      a[i].rotation.set(press + flex, bend * mix(0.037, 0.18, w), 0.038 * Math.sin(phase - w * 1.88) * swim, 'YXZ')
    }
    // 转弯时内侧胸鳍略收，出水时两片胸鳍向下压，尾柄继续以较小幅度摆动。
    const glide = smooth(-0.26, 0.68, spot.y)
    for (let k = 6; k <= 7; k++) {
      const side = k === 6 ? -1 : 1
      const roll = 0.061 * Math.sin(phase * 0.39 + side * 0.24) + 0.082 * swim - 0.26 * glide + 0.067 * pitch
      const fold = side * (-0.069 * swim - 0.137 * glide) + 0.24 * bend
      a[k].rotation.set(0.23 * pitch, fold, side * roll + 0.29 * bank, 'YXZ')
    }
    const mat = this.mesh.material
    mat.emissive.setRGB(0.006 + 0.009 * night, 0.011 + 0.043 * night, 0.017 + 0.071 * night)
    this.mesh.updateMatrixWorld(true)
    for (const c of this.cross) {
      this.carried(c.center, 0, c.base, c.z)
      this.carried(c.up, 0, c.base + c.y, c.z).sub(c.center)
      this.carried(c.right, c.x, c.base, c.z).sub(c.center)
    }
    const ridge = this.large ? upperWhale : upperDolphin
    for (let i = 0; i < dorsalMark.length; i++) {
      const k = anchors[i]
      this.markers[i].set(0, ridge[i], dorsalMark[i] - spine[k]).applyMatrix4(a[k].matrixWorld)
    }
    this.breathing.set(0, this.large ? 0.238 : 0.282, this.large ? -0.446 : -0.612).applyMatrix4(a[0].matrixWorld)
    this.fluke.set(0, -0.017, 1.109 - spine[5]).applyMatrix4(a[5].matrixWorld)
    for (let i = 0; i < 2; i++)
      this.markers[i + dorsalMark.length]
        .set((i === 0 ? -1 : 1) * (this.large ? 0.414 : 0.33), -0.021, 1.201 - spine[5])
        .applyMatrix4(a[5].matrixWorld)
  }
}
