import * as T from 'three'
import { Sculpt, cubic, pigment } from '../../actors/shape'
import { TAU, angle, clamp, mix, smooth } from '../../engine/math'
import { surface } from '../../world/terrain'

const fur = 0xffaa4b
const orange = 0xea792a
const ginger = 0xbc4a18
const white = 0xfff7dc
const ivory = 0xffe6c9
const line = 0x492830
const pink = 0xee8370
const shell = 0xffc247
const copper = 0xc36a27

/** 前后脚着地时走过的距离必须和身体实际前移量相等。跑快时步幅变大，腾空比重也更高。 */
export const stride = (pace: number) => 0.07 + 0.68 * pace

/** 猫的局部造型沿用人物的厘米制。皮毛、眼睑、耳朵、腿和尾巴共享一张蒙皮。 */
class CatSkin {
  readonly shape = new Sculpt()
  readonly joints: T.Bone[] = []
  private readonly origin: T.Vector3[] = []
  private readonly index: number[] = []
  private readonly weight: number[] = []

  bone(parent: T.Bone | null, name: string, x = 0, y = 0, z = 0) {
    const node = new T.Bone()
    node.name = name
    node.position.set(x, y, z)
    const at = node.position.clone()
    if (parent) {
      parent.add(node)
      at.add(this.origin[this.joints.indexOf(parent)])
    }
    this.joints.push(node)
    this.origin.push(at)
    return node
  }

  part(bone: T.Bone, draw: (s: Sculpt) => void) {
    const start = this.shape.count
    const id = this.joints.indexOf(bone)
    draw(this.shape)
    this.shape.transform(start, (p) => p.add(this.origin[id]))
    for (let i = start; i < this.shape.count; i++) {
      this.index.push(id, 0, 0, 0)
      this.weight.push(1, 0, 0, 0)
    }
  }

  /** 相邻骨段交叠处用双权重，如抬胸时腰线保持连续。 */
  seam(start: number, segment: (x: number, y: number, z: number) => [T.Bone, T.Bone, number]) {
    const v = this.shape.xyz
    for (let k = start; k < this.shape.count; k++) {
      const [a, b, t] = segment(v[3 * k], v[3 * k + 1], v[3 * k + 2])
      this.index[k * 4] = this.joints.indexOf(a)
      this.index[k * 4 + 1] = this.joints.indexOf(b)
      this.weight[k * 4] = 1 - t
      this.weight[k * 4 + 1] = t
    }
  }

  finish() {
    const geo = this.shape.geometry()
    geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(this.index, 4))
    geo.setAttribute('skinWeight', new T.Float32BufferAttribute(this.weight, 4))
    const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
    const mesh = new T.SkinnedMesh(geo, material)
    mesh.add(this.joints[0])
    mesh.bind(new T.Skeleton(this.joints))
    mesh.castShadow = mesh.receiveShadow = true
    mesh.frustumCulled = false
    mesh.name = '鱼摊猫 · 橘白毛与足垫'
    mesh.scale.setScalar(0.01)
    return mesh
  }
}

/** 连续脊线截面，腹部收窄，臀肌和胸腔各有独立体积。 */
function body(skin: CatSkin, base: T.Bone, chest: T.Bone, hip: T.Bone, low: boolean) {
  const shape = skin.shape,
    first = shape.count
  const rows = [
    [-20.3, 25.9, 0.3, 0.6],
    [-18.6, 25.3, 5.4, 6.6],
    [-15.1, 23.5, 7.23, 8.52],
    [-10.2, 22.3, 7.81, 9.33],
    [-4.8, 21.9, 7.44, 8.95],
    [1.2, 22.17, 6.65, 7.26],
    [6.8, 22.5, 7.1, 7.33],
    [12.5, 22.9, 7.99, 8.21],
    [16.4, 22.7, 7.71, 7.9],
    [19.9, 22.1, 5.5, 5.82],
    [21.4, 21.8, 2.38, 3.54],
    [21.9, 21.9, 0.11, 0.14],
  ]
  skin.part(base, (b) => {
    const coat = new T.Color(),
      under = new T.Color()
    b.grid(
      low ? 25 : 53,
      low ? 39 : 83,
      (u, t) => {
        const a = TAU * u,
          up = Math.cos(a),
          side = Math.sin(a)
        const z = cubic(rows, t, 0),
          y = cubic(rows, t, 1) + cubic(rows, t, 3) * up
        const x = cubic(rows, t, 2) * side * (1 - 0.054 * up)
        const s = z + 0.88 * Math.sin(a * 2.7 + 0.3) + 0.61 * Math.sin(z * 0.29 - 0.51) + (1 - up) * 2.02
        const w = Math.sin(0.94 * s + 0.36) + 0.16 * Math.cos(2.07 * s)
        const belly = -0.45 + 0.083 * Math.sin(z * 0.41 + 0.83) + 0.022 * Math.cos(z * 2.7)
        const bib = smooth(belly + 0.09, belly - 0.053, up)
        const neck = smooth(-9.18, -16.4, z) * smooth(0.62, 0.24, up)
        const stripe = smooth(0.41, 0.69, w - 0.39 * smooth(0.87, -0.06, up)) * smooth(-0.29, 0.21, up)
        coat.copy(pigment(fur)).lerp(pigment(orange), smooth(-0.03, 0.82, up))
        coat.lerp(pigment(ginger), stripe * 0.87)
        under.copy(pigment(white)).lerp(pigment(ivory), smooth(0.21, -1, up) * 0.35)
        coat.lerp(under, Math.max(bib, neck))
        b.v(x, y, z, coat, 0.87 + 0.11 * (up * 0.5 + 0.5) + bib * 0.1)
      },
      true,
      true
    )
  })
  skin.seam(first, (_x, _y, z) => [chest, hip, smooth(-13, 13, z)])
  skin.part(chest, (b) => {
    b.stroke(
      white,
      [
        [0, -2.16, -3.04, 5.56, 6.24],
        [0, 2.5, -4.59, 6.61, 6.31],
        [0, 6.23, -6.41, 6.03, 5.56],
        [0, 8.24, -7.21, 5.06, 4.6],
      ],
      [1, 0, 0],
      low ? 10 : 17,
      2
    )
    for (const sign of [-1, 1]) {
      b.stroke(
        white,
        [
          [3.7 * sign, 1.74, -6.31, 1.98, 1.86],
          [4.63 * sign, -0.71, -5.89, 1.15, 1.43],
          [5.41 * sign, -2.16, -5.61, 0.02, 0.02],
        ],
        [1, 0, 0],
        7,
        2
      )
    }
    // 朱红项圈与刻着细纹的旧铃铛。
    b.loft(
      0xb4232b,
      [
        [2.7, 6.36, 6.73, 0, -4.87],
        [2.98, 6.94, 7.09, 0, -4.96],
        [4.1, 6.83, 6.89, 0, -5.23],
        [4.28, 6.38, 6.44, 0, -5.29],
      ],
      18
    )
    b.oval(shell, 0, 2.67, -11.68, 0.54, 0.67, 0.48, 8, 4)
    b.oval(copper, 0, 1.42, -11.95, 1.13, 1.28, 0.67, 10, 6)
    b.oval(shell, 0, 1.57, -12.16, 1.16, 1.08, 0.72, 12, 6)
    b.line(
      0x743c1f,
      0.094,
      [
        [-0.83, 1.44, -12.74],
        [0, 1.34, -12.92],
        [0.83, 1.44, -12.74],
      ],
      4
    )
    b.oval(0xfff3a5, -0.4, 1.94, -12.77, 0.27, 0.15, 0.13, 7, 3)
  })
}

function headSurface(skin: CatSkin, head: T.Bone, low: boolean) {
  const rows = [
    [-6.19, 0.002, 0.003, -1.69],
    [-5.74, 3.11, 3.2, -1.31],
    [-4.31, 5.52, 4.44, -0.58],
    [-2.26, 7.08, 5.65, -0.25],
    [0.16, 7.66, 6.46, 0.06],
    [2.85, 7.16, 6.29, 0.21],
    [4.95, 6.08, 5.28, 0.58],
    [6.68, 3.78, 3.55, 0.72],
    [7.16, 0.004, 0.008, 0.54],
  ]
  skin.part(head, (b) => {
    const coat = new T.Color()
    b.grid(low ? 32 : 58, low ? 22 : 34, (u, t) => {
      const a = u * TAU
      const y = cubic(rows, t, 0)
      const x = cubic(rows, t, 1) * Math.sin(a)
      const z = cubic(rows, t, 3) + cubic(rows, t, 2) * Math.cos(a)
      const face = smooth(0.76, -2.41, z)
      const gap = 2.69 - 0.39 * y - 0.03 * y * y
      const cream = Math.max(smooth(-1.81, -2.68, y), smooth(gap + 0.42, gap - 0.08, Math.abs(x))) * face
      const stripe =
        smooth(0.44, 0.8, Math.cos(x * 1.73 + 0.33 * Math.sin(y * 0.73))) * smooth(2.54, 4.41, y) +
        smooth(0.45, 0.86, Math.sin(y * 1.73 + 0.71 * Math.cos(x * 0.46))) * smooth(0.9, 3.8, z)
      coat.copy(pigment(fur)).lerp(pigment(orange), smooth(2.45, 5.51, y))
      coat.lerp(pigment(ginger), clamp(stripe * 0.81)).lerp(pigment(white), cream)
      b.v(x, y, z, coat, 0.91 + 0.11 * t)
    })
    for (const k of [-1, 1]) {
      // 腮毛向耳后收起，各留两绺长短不同的毛尖。
      b.stroke(
        fur,
        [
          [5.4 * k, 0.36, -0.65, 1.97, 2.44],
          [6.93 * k, -0.64, -0.6, 1.38, 1.8],
          [8.14 * k, -1.52, -0.65, 0.02, 0.02],
        ],
        [0, 1, 0],
        7,
        2
      )
      b.stroke(
        white,
        [
          [4.68 * k, -2.43, -1.62, 1.74, 1.9],
          [6.12 * k, -2.7, -1.31, 1.14, 1.52],
          [7.54 * k, -3.52, -0.89, 0.02, 0.02],
        ],
        [0, 1, 0],
        7,
        2
      )
      for (let j = 0; j < 2; j++) {
        const d = j * 1.04
        b.stroke(
          ginger,
          [
            [5.04 * k, -0.61 - d, -4.42, 0.022, 0.03],
            [6.26 * k, -0.29 - d, -3.47, 0.38, 0.28],
            [7.26 * k, 0.23 - d, -1.86, 0.19, 0.23],
            [7.55 * k, 0.36 - d, -0.94, 0.008, 0.008],
          ],
          [0, 1, 0],
          6,
          2
        )
      }
      b.oval(white, 1.32 * k, -2.18, -5.34, 2.16, 1.62, 1.89, low ? 9 : 14, 8, -0.091 * k)
      for (let j = 0; j < 3; j++) {
        const y = -1.87 - 0.42 * j
        b.oval(0xbd8269, (1.71 + 0.27 * (j % 2)) * k, y, -7.19, 0.103, 0.08, 0.063, 6, 3)
        b.stroke(
          0xfff2d6,
          [
            [2.26 * k, y, -6.91, 0.056],
            [4.74 * k, y + 0.21 - 0.23 * j, -7.76, 0.054],
            [(8.21 + 0.53 * j) * k, y + 0.91 - 0.83 * j, -8.07, 0.037],
            [(10.72 + 0.32 * j) * k, y + 1.34 - 1.42 * j, -7.74, 0.01],
          ],
          [0, 1, 0],
          4,
          low ? 1 : 2
        )
      }
    }
    b.loft(
      0x884237,
      [
        [-2.08, 0.13, 0.14, 0, -7.21],
        [-1.28, 1.05, 0.48, 0, -7.06],
        [-1.02, 0.92, 0.41, 0, -7.03],
        [-0.96, 0.07, 0.07, 0, -7.05],
      ],
      9
    )
    b.loft(
      pink,
      [
        [-1.92, 0.17, 0.19, 0, -7.36],
        [-1.29, 0.98, 0.46, 0, -7.16],
        [-1.048, 0.78, 0.28, 0, -7.12],
        [-0.978, 0.07, 0.07, 0, -7.12],
      ],
      9
    )
    b.oval(0xffceb7, -0.29, -1.24, -7.598, 0.27, 0.088, 0.08, 7, 4)
    b.line(
      line,
      0.086,
      [
        [0, -1.93, -7.18],
        [0, -2.61, -7.11],
      ],
      4
    )
    for (const k of [-1, 1]) {
      b.stroke(
        line,
        [
          [0, -2.56, -7.13, 0.098],
          [0.83 * k, -3.11, -7.05, 0.096],
          [1.65 * k, -3.16, -6.79, 0.059],
          [2.26 * k, -2.78, -6.55, 0.012],
        ],
        [0, 1, 0],
        5,
        2
      )
    }
  })
}

function ear(skin: CatSkin, head: T.Bone, side: number, low: boolean) {
  const pinna = skin.bone(head, side < 0 ? '左耳' : '右耳', 4.65 * side, 3.9, 0.04)
  skin.part(pinna, (b) => {
    const rows = [
      [-0.93, 3.4, 2.61, 0.12, -0.04],
      [0.79, 3.13, 2.35, 0.61, -0.028],
      [3.22, 2.21, 1.69, 1.42, -0.01],
      [5.28, 1.23, 0.99, 2.35, 0.14],
      [6.55, 0.44, 0.47, 2.85, 0.32],
      [6.7, 0.004, 0.004, 2.91, 0.31],
    ]
    b.grid(low ? 10 : 16, low ? 8 : 13, (s, t) => {
      const a = TAU * s
      const x = cubic(rows, t, 3) * side + Math.sin(a) * cubic(rows, t, 1)
      const y = cubic(rows, t, 0),
        z = cubic(rows, t, 4) + Math.cos(a) * cubic(rows, t, 2)
      b.v(x, y, z, y > 5.34 ? ginger : y > 2.42 ? orange : fur, 0.82 + t * 0.25)
    })
    const blend = new T.Color()
    b.grid(
      9,
      12,
      (u, t) => {
        const q = 0.106 + 0.692 * t
        const a = Math.PI + (u - 0.5) * (1.77 - 0.18 * t)
        const x = cubic(rows, q, 3) * side + Math.sin(a) * cubic(rows, q, 1)
        const y = cubic(rows, q, 0) + 0.41 * (1 - t) * Math.abs(u - 0.5)
        const z = cubic(rows, q, 4) + Math.cos(a) * cubic(rows, q, 2) - 0.083
        blend
          .copy(pigment(0xc45850))
          .lerp(pigment(0xffbd91), smooth(0.04, 0.44, Math.min(u, 1 - u)) * 0.62 + t * 0.31)
        b.v(x, y, z, blend)
      },
      false
    )
    b.stroke(
      ivory,
      [
        [-0.83 * side, 0.064, -2.51, 0.25],
        [0.38 * side, 0.69, -2.37, 0.32],
        [1.53 * side, 1.93, -1.98, 0.024],
      ],
      [0, 1, 0],
      6,
      2
    )
    if (!low)
      b.stroke(
        white,
        [
          [0.14 * side, 0.41, -2.25, 0.17],
          [1.09 * side, 0.51, -2.39, 0.24],
          [2.29 * side, 1.41, -1.86, 0.02],
        ],
        [0, 1, 0],
        6,
        2
      )
  })
  return pinna
}

function eye(skin: CatSkin, head: T.Bone, side: number) {
  const orbit = skin.bone(head, side < 0 ? '左眼' : '右眼', 3.13 * side, 0.43, -5.57)
  const pupil = skin.bone(orbit, '瞳孔', 0, 0, -0.24)
  const lid = skin.bone(head, '笑眼', 3.13 * side, 0.43, -5.57)
  skin.part(orbit, (b) => {
    const tone = new T.Color()
    b.grid(28, 16, (u, t) => {
      const a = TAU * u,
        r = 0.01 + 0.99 * t
      const x = 1.84 * Math.cos(a) * r,
        y = 1.69 * Math.sin(a) * r * (1 - 0.12 * Math.abs(Math.cos(a))) + 0.063 * side * x
      const z = -0.21 - 0.69 * (1 - r * r)
      tone.copy(pigment(0x13443f)).lerp(pigment(0x9add7b), smooth(0.8, -0.81, y))
      tone.lerp(pigment(0xffdb63), smooth(0.77, 0.94, r) * 0.92)
      tone.lerp(pigment(line), smooth(0.92, 0.97, r))
      b.v(x, y, z, tone)
    })
    b.stroke(
      line,
      [
        [-1.87 * side, -0.04, -0.11, 0.018],
        [-1.17 * side, 1.23, -0.27, 0.132],
        [0.34 * side, 1.64, -0.19, 0.17],
        [1.64 * side, 1.03, -0.21, 0.16],
        [2.13 * side, 0.69, -0.21, 0.017],
      ],
      [0, 1, 0],
      5,
      3
    )
  })
  skin.part(pupil, (b) => {
    b.oval(0x132732, 0, 0.081, -0.52, 0.724, 1.34, 0.234, 24, 16)
    b.oval(0xfffaf0, -0.318, 0.61, -0.706, 0.284, 0.316, 0.131, 11, 7)
    b.oval(0xdefaff, 0.447, -0.347, -0.689, 0.133, 0.123, 0.078, 8, 5)
  })
  skin.part(lid, (b) => {
    b.stroke(
      line,
      [
        [-1.78, -0.31, -0.34, 0.011],
        [0, 0.31, -0.78, 0.154],
        [1.78, -0.26, -0.36, 0.018],
      ],
      [0, 1, 0],
      6,
      5
    )
  })
  return { orbit, pupil, lid }
}

function mouth(skin: CatSkin, head: T.Bone) {
  const chin = skin.bone(head, '下颌', 0, -2.69, -3.19)
  const cavity = skin.bone(head, '哈欠', 0, -3.04, -6.27)
  skin.part(chin, (b) => {
    b.oval(white, 0, -1.51, -1.89, 2.71, 1.32, 1.92, 12, 7)
    b.oval(0xb24b51, 0, -0.49, -2.41, 1.85, 0.42, 1.12, 13, 6)
    b.oval(0xfa8883, 0, -0.31, -2.91, 1.44, 0.22, 0.881, 13, 6)
    for (const k of [-1, 1])
      b.loft(
        white,
        [
          [-0.68, 0.43, 0.35, 1.58 * k, -2.39],
          [0.24, 0.23, 0.22, 1.57 * k, -2.39],
          [0.51, 0.02, 0.02, 1.51 * k, -2.4],
        ],
        8
      )
  })
  skin.part(cavity, (b) => {
    b.oval(0x622137, 0, -1.68, 0, 2.13, 1.91, 0.816, 14, 9)
    b.oval(0xf28481, 0, -2.31, -0.51, 1.48, 0.732, 0.48, 13, 7)
    for (const k of [-1, 1])
      b.loft(
        white,
        [
          [-1.18, 0.026, 0.026, 1.53 * k, -0.56],
          [-0.28, 0.27, 0.21, 1.48 * k, -0.53],
        ],
        7
      )
  })
  const tongue = skin.bone(head, '舔爪', 0, -3.19, -7.09)
  skin.part(tongue, (b) => {
    b.stroke(
      0xf17c77,
      [
        [0, 0.03, 0.19, 0.25, 0.16],
        [0, -0.07, -0.41, 0.84, 0.27],
        [0, -0.52, -1.13, 0.73, 0.233],
        [0, -0.83, -1.35, 0.49, 0.21],
        [0, -0.93, -1.42, 0.015, 0.017],
      ],
      [1, 0, 0],
      8,
      2
    )
    b.line(
      0xb45661,
      0.039,
      [
        [0, 0.182, -0.46],
        [0, -0.14, -0.94],
        [0, -0.38, -1.18],
      ],
      4
    )
  })
  return { chin, cavity, tongue }
}

const down = new T.Vector3(0, -1, 0)
const back = new T.Vector3(0, 0, 1)
const axis = new T.Vector3()

function between(bone: T.Bone, p: T.Vector3, q: T.Vector3, nominal: number) {
  axis.subVectors(q, p)
  bone.position.copy(p)
  bone.scale.y = Math.max(0.02, axis.length() / nominal)
  bone.quaternion.setFromUnitVectors(down, axis.normalize())
}

/** 前肘向后、后膝向前。两节逆运动学固定脚掌，趴卧时肘部不埋入沙面。 */
function leg(skin: CatSkin, base: T.Bone, side: number, rear: boolean, low: boolean) {
  const top = skin.bone(base, rear ? '后腿' : '前腿')
  const lower = skin.bone(base, '小腿')
  const hock = rear ? skin.bone(base, '跗骨') : null
  const foot = skin.bone(base, '白袜')
  const n = low ? 8 : 11
  skin.part(top, (b) => {
    const r = rear ? 4.51 : 3.12
    b.loft(
      fur,
      [
        [-11.53, 0.14, 0.15],
        [-11.12, 1.43, 1.75],
        [-10.03, 2.13, 2.21],
        [-8.26, 2.45, 2.87],
        [-4.47, r * 0.91, r * 1.17],
        [-1.5, r, r * 1.19],
        [1.56, r * 0.88, r * 1.1],
        [3.62, r * 0.49, r * 0.72],
        [4.18, 0.02, 0.05],
      ],
      n,
      2,
      (_a, t) => 0.96 + 0.12 * t
    )
    if (rear) {
      for (let i = 0; i < 2; ++i) {
        const y = -2.23 - i * 1.64
        b.stroke(
          ginger,
          [
            [3.71 * side, y + 0.24, -2.9, 0.033],
            [4.54 * side, y, 0.01, 0.39],
            [3.73 * side, y - 0.48, 2.76, 0.031],
          ],
          [0, 1, 0],
          6,
          2
        )
      }
    }
  })
  skin.part(lower, (b) => {
    b.loft(
      fur,
      [
        [-10.1, 0.12, 0.17],
        [-9.5, 1.3, 1.51],
        [-5.62, 1.58, 1.82],
        [-2.14, 2.21, 2.47],
        [0, 2.12, 2.25],
        [1.07, 1.51, 1.54],
        [1.61, 0.024, 0.021],
      ],
      n,
      2
    )
    if (!rear)
      b.loft(
        white,
        [
          [-11, 0.13, 0.22],
          [-10.42, 1.51, 1.54],
          [-8.46, 1.68, 1.74],
          [-5.62, 1.66, 1.93],
          [-4.9, 1.16, 1.62],
        ],
        n
      )
    else
      b.loft(
        ginger,
        [
          [-5.49, 1.64, 1.94],
          [-4.82, 1.81, 2.07],
        ],
        n
      )
  })
  if (hock)
    skin.part(hock, (b) =>
      b.loft(
        white,
        [
          [-7.35, 0.19, 0.27],
          [-6.58, 1.52, 1.61],
          [-1.6, 1.67, 1.71],
          [0, 1.74, 1.82],
          [1.12, 0.08, 0.15],
        ],
        n,
        2
      )
    )
  skin.part(foot, (b) => {
    b.oval(white, 0, -0.59, -0.84, 2.31, 1.91, 3.12, n, 6)
    for (const k of [-1, 0, 1]) b.oval(ivory, k * 1.13, -1.28, -2.63 + 0.23 * Math.abs(k), 0.92, 1.24, 1.63, 7, 5)
  })
  const shoulder = new T.Vector3(),
    elbow = new T.Vector3(),
    middle = new T.Vector3(),
    paw = new T.Vector3()
  function pose(
    center: T.Vector3,
    phase: number,
    pace: number,
    sit: number,
    loaf: number,
    stretch: number,
    origin: T.Vector3,
    heading: number,
    wash: number,
    wipe: number,
    lick: number
  ) {
    const state = 1 - (1 - sit) * (1 - loaf)
    const t = (((phase / TAU + (side < 0 ? 0.5 : 0) + (rear ? 0.41 + 0.076 * pace : 0)) % 1) + 1) % 1
    const stance = 0.586 - 0.313 * pace
    const sweep = t < stance ? mix(-1, 1, t / stance) : Math.cos(((t - stance) / (1 - stance)) * Math.PI)
    const lift = t < stance ? 0 : Math.sin(((t - stance) / (1 - stance)) * Math.PI)
    const reach = stride(pace) * 50 * stance * smooth(0.008, 0.22, pace)
    const x = (rear ? 5.39 + state * 0.71 : 4.24 + loaf * 0.91) * side
    shoulder.copy(center)
    shoulder.x = x * 0.9
    shoulder.y -= rear ? 0.02 : 0.22
    const fz = rear ? mix(12.81, 1.09, state) : mix(-13.56, -20.4, loaf) - stretch * 6.5
    paw.set(x, 2.48, fz + reach * sweep)
    const a = origin.x + 0.01 * (x * Math.cos(heading) - paw.z * Math.sin(heading))
    const c = origin.z + 0.01 * (x * Math.sin(heading) + paw.z * Math.cos(heading))
    const offset = clamp(100 * (surface(a, c) - origin.y), -8.6, 8.6)
    paw.y += offset + lift * pace * (3.74 + 1.05 * pace)
    const cleaning = !rear && side === 1 ? wash : 0
    if (cleaning > 0) {
      // 爪垫先翻到嘴边，随后从耳朵旁顺着面颊抹下，肘关节跟着腕部求解。
      paw.x = mix(paw.x, 2.14 + 6.78 * wipe, cleaning)
      paw.y = mix(paw.y, center.y - 2.28 + 11.64 * wipe - 0.18 * lick, cleaning)
      paw.z = mix(paw.z, -22.76 - 2.1 * Math.sin(Math.PI * wipe) + 1.88 * wipe, cleaning)
    }
    const bend = rear ? -1 : 1
    middle.copy(paw)
    if (rear) {
      middle.y += mix(6.34, 1.72, state)
      middle.z += mix(4.29, 9.1, state)
    }
    const dy = middle.y - shoulder.y,
      dz = middle.z - shoulder.z
    const span = Math.max(0.01, Math.hypot(dy, dz))
    const knee =
      Math.sqrt(Math.max(0.19, 10.88 ** 2 - Math.min(10.86, span * 0.5) ** 2)) * (rear ? 1 : 0.56 + 0.19 * pace)
    elbow.lerpVectors(shoulder, middle, 0.5)
    elbow.y += (dz / span) * knee * bend
    elbow.z -= (dy / span) * knee * bend
    if (rear) {
      elbow.y = mix(elbow.y, paw.y + 4.98, state)
      elbow.z = mix(elbow.z, 3.55, state)
      elbow.x += side * state * 1.29
    } else {
      elbow.y = mix(elbow.y, paw.y + 2.55, loaf)
      elbow.z = mix(elbow.z, -6.52, loaf)
      elbow.x += cleaning * (2.92 + 1.61 * wipe)
    }
    elbow.y = Math.max(elbow.y, offset + 2.41)
    between(top, shoulder, elbow, 10.44)
    between(lower, elbow, middle, 9.8)
    if (hock) between(hock, middle, paw, 6.87)
    foot.position.copy(paw)
    foot.rotation.set(-lift * pace * 0.27 + cleaning * (0.96 + 0.44 * wipe), cleaning * 0.19, -cleaning * 0.32)
  }
  return Object.assign(pose, { paw })
}

/** 以等长小段积分尾巴的曲率，静止时卷到身侧，奔跑时后掠。 */
function tail(skin: CatSkin, base: T.Bone, low: boolean) {
  const count = 13,
    len = 3.12
  const bones = Array.from({ length: count + 1 }, (_, i) => skin.bone(base, '环尾', 0, 0, i * len))
  const start = skin.shape.count
  skin.part(base, (b) => {
    b.grid(
      low ? 7 : 10,
      52,
      (u, t) => {
        const a = TAU * u
        const end = 1 - smooth(0.94, 1, t)
        const radius = (1.87 + 0.42 * Math.sin(t * 2.1)) * end + 0.053
        const c = t > 0.8 ? white : t < 0.13 ? orange : Math.cos(t * TAU * 5.58) > 0.18 ? ginger : fur
        b.v(Math.sin(a) * radius, Math.cos(a) * radius, t * count * len, c, 0.86 + 0.18 * Math.cos(a))
      },
      true,
      true
    )
  })
  skin.seam(start, (_x, _y, z) => {
    const u = clamp(z / len, 0, count)
    const i = Math.min(count - 1, Math.floor(u))
    return [bones[i], bones[i + 1], u - i]
  })
  const pos = new T.Vector3(),
    dir = new T.Vector3(),
    last = back.clone(),
    turn = new T.Quaternion()
  return (time: number, hip: T.Vector3, pace: number, sit: number, loaf: number, pet: number) => {
    const rest = 1 - (1 - sit) * (1 - loaf)
    pos.copy(hip)
    pos.y += 1.62
    pos.z += 5.08
    last.copy(back)
    for (let i = 0; i <= count; i++) {
      const t = i / count
      const flick = Math.sin(time * 2.63 - 4.9 * t) * 0.46 + Math.sin(time * 5.1 - 7.5 * t) * 0.19
      const straight = mix(1.08 + 0.73 * t + 0.27 * flick, 0.16 + 0.51 * t + 0.18 * flick, pace) + pet * 0.29
      const downCurve = -1.29 + 1.28 * smooth(0.06, 0.48, t) + smooth(0.58, 1, t) * (0.35 + flick * 0.43)
      const pitch = mix(straight, downCurve, rest)
      const yaw = mix(flick + 0.23 * Math.sin(time * 0.82), 0.54 + t * 3.47 + 0.31 * flick, rest)
      dir.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))
      const b = bones[i]
      b.position.copy(pos)
      turn.setFromUnitVectors(last, dir)
      if (i) b.quaternion.copy(turn).multiply(bones[i - 1].quaternion)
      else b.quaternion.copy(turn)
      last.copy(dir)
      pos.addScaledVector(dir, len)
      pos.y = Math.max(2.54, pos.y)
    }
  }
}

export type CatPose = {
  time: number
  phase: number
  pace: number
  sit: number
  loaf: number
  yawn: number
  pet: number
  alert: number
  look: number
  focusY: number
  position: T.Vector3
  heading: number
  night: number
  handHeight?: number
  wash?: number
  washTime?: number
}

export function catModel(low: boolean) {
  const skin = new CatSkin()
  const base = skin.bone(null, '七两')
  const chest = skin.bone(base, '前胸', 0, 23, -12)
  const hip = skin.bone(base, '腰背', 0, 23, 13)
  const head = skin.bone(chest, '脑袋', 0, 9.2, -8.53)
  body(skin, base, chest, hip, low)
  headSurface(skin, head, low)
  const ears = [ear(skin, head, -1, low), ear(skin, head, 1, low)]
  const eyes = [eye(skin, head, -1), eye(skin, head, 1)]
  const { chin, cavity, tongue } = mouth(skin, head)
  const paws = [
    leg(skin, base, -1, false, low),
    leg(skin, base, 1, false, low),
    leg(skin, base, -1, true, low),
    leg(skin, base, 1, true, low),
  ]
  const tailPose = tail(skin, base, low)
  const mesh = skin.finish()
  const ground = (p: T.Vector3, z: number, yaw: number) =>
    clamp((surface(p.x - z * Math.sin(yaw) * 0.01, p.z + z * Math.cos(yaw) * 0.01) - p.y) * 100, -6, 6)
  function pose(p: CatPose) {
    const { time: t, phase, pace, sit, loaf, yawn, pet, alert, position, heading, night } = p
    const breath = Math.sin(t * 2.83) * 0.37
    const bob = Math.sin(phase * 2 - 0.48) * pace * 0.87
    const stretch = yawn * smooth(0.2, 0.8, loaf)
    chest.position.set(
      -Math.sin(phase) * pace * 0.54,
      23 + (breath + bob) * (1 - loaf * 0.6) - 1.37 * sit - 13.28 * loaf + ground(position, -12, heading),
      -12.19 - loaf * 0.72
    )
    if (p.handHeight !== undefined && pet > 0) {
      const touch = 23 + 100 * (p.handHeight - position.y)
      chest.position.y += pet * clamp(touch - chest.position.y, -5.7, 5.7)
    }
    hip.position.set(
      Math.sin(phase) * pace * 0.73,
      23 +
        breath * 0.7 +
        Math.sin(phase * 2 + 0.6) * pace * 0.92 -
        14.35 * sit -
        13.82 * loaf +
        ground(position, 13, heading),
      13 - 2.67 * sit - 0.62 * loaf
    )
    const wash = (p.wash ?? 0) * sit * (1 - alert) * (1 - pet) * (1 - yawn)
    const cycle = (p.washTime ?? 0) % 2.43
    const wipe = smooth(1.02, 1.49, cycle) * smooth(2.26, 1.67, cycle)
    const lick = smooth(0.11, 0.29, cycle) * smooth(1.19, 0.86, cycle) * (0.5 + 0.5 * Math.sin(16.74 * cycle))
    const look = mix(clamp(angle(p.look), -1.08, 1.08), 0.213 + 0.146 * wipe, wash)
    head.position.set(
      0.56 * wash,
      9.2 + alert * 0.91 + pet * 0.31 + yawn * 1.12 - loaf * 4.74 + breath * 0.33 - wash * (0.86 + 0.47 * lick),
      -8.53 - loaf * 2.73 + alert * 0.31 - 0.46 * wash
    )
    head.rotation.set(
      0.007 +
        0.29 * alert +
        p.focusY +
        pet * 0.34 +
        yawn * 0.61 -
        loaf * 0.21 +
        0.063 * Math.sin(t * 2) * pace -
        wash * (0.63 + 0.11 * lick - 0.18 * wipe),
      -look,
      Math.sin(t * 4.5) * pet * 0.135 +
        alert * 0.084 * Math.sin(t * 1.41) -
        0.041 * look -
        wash * (0.076 + 0.255 * wipe),
      'YXZ'
    )
    const blink = Math.max(0, 1 - Math.abs(((t + 0.81) % 4.97) - 2.11) * 9.4)
    const close = Math.max(blink, loaf * 0.79, yawn, pet * 0.95, wash * (0.27 + 0.71 * wipe + 0.083 * lick))
    for (let i = 0; i < 2; i++) {
      const sign = i === 0 ? -1 : 1
      const twitch = Math.max(0, Math.sin(t * 2.01 + sign * 0.82)) ** 14 * Math.sin(t * 28) * 0.19
      ears[i].rotation.set(
        -0.04 - twitch - 0.11 * loaf,
        0.17 * sign + look * 0.21 + twitch * 0.45,
        sign * (-0.05 - pet * 0.27 - loaf * 0.13) + twitch
      )
      const { orbit, pupil, lid } = eyes[i]
      orbit.rotation.y = lid.rotation.y = -sign * 0.34
      orbit.scale.y = Math.max(0.006, 1 - close * 1.21)
      orbit.scale.x = 1 - 0.999 * smooth(0.64, 0.82, close)
      pupil.position.x = clamp(look, -1, 1) * 0.25
      pupil.scale.x = 0.94 + 0.3 * night
      lid.scale.y = 0.001 + smooth(0.58, 0.8, close) * 0.98
      lid.scale.x = 0.001 + smooth(0.58, 0.8, close) * 0.98
    }
    cavity.scale.y = 0.001 + yawn * 1.033
    cavity.scale.x = 0.001 + smooth(0.04, 0.31, yawn)
    tongue.scale.setScalar(0.001 + wash * lick)
    tongue.rotation.x = -0.29 - 0.21 * lick
    chin.rotation.x = -0.96 * yawn - 0.18 * wash * lick
    for (let i = 0; i < paws.length; ++i)
      paws[i](
        i < 2 ? chest.position : hip.position,
        phase,
        pace,
        sit,
        loaf,
        stretch,
        position,
        heading,
        wash,
        wipe,
        lick
      )
    tailPose(t, hip.position, pace, sit, loaf, pet)
  }
  return { mesh, pose, feet: paws.map((leg) => leg.paw) }
}
