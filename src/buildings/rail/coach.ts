import * as T from 'three'
import { Workshop, type Point, pi } from '../workshop'
import { shell } from '../fittings'
import {
  type SetPiece,
  openSlidingDoor,
  smooth,
  sideZ,
  floorY,
  archedRoof,
  label,
  printFont,
  stripe,
  gold,
  brass,
  cream,
  parchment,
  teal,
  deep,
  enamel,
  turquoise,
  dark,
  graphite,
  red,
  timber,
} from './shared'
import { bogie, underframe } from './rolling'

const left = -10.689,
  right = 3.891
const paneCenters = [-9.377, -7.684, -5.991, -4.298, -2.605, 2.657]
const paneHalf = 0.622
const jamb = 0.857
const wall = sideZ - 0.076
const cushion = [0x9b4431, 0x9d462d, 0x934032, 0xa64c33]
const lensGold = 0xfda449
const glowWhite = 0xffe6a3
export const coachPivots = [-8.671, 1.913]
export const coachLength = right - left + 0.703
// 自由行走版沿用同一车身和滑门，座椅、连廊与窗栓由新场景独立布置。
export { left, right, paneCenters, jamb, undercarriage, panels, trimFront, vestibule, doorLeaf }

/** 不透明车体单独提交。真实窗洞内有座席、行李架和光源，薄玻璃只留下反光。 */
class Glazing {
  private positions: number[] = []
  private colors: number[] = []
  add(x: number, z: number, hw: number, low: number, high: number, strength: number) {
    const emit = (u: number, v: number, r: number, g: number, blue: number, alpha: number) => {
      this.positions.push(x + hw * u, low + (high - low) * v, z)
      this.colors.push(r, g, blue, alpha * strength)
    }
    const a = () => emit(-1, 0, 0.421, 0.176, 0.058, 0.162)
    const b = () => emit(1, 0, 0.614, 0.285, 0.105, 0.246)
    const c = () => emit(1, 1, 1, 0.513, 0.162, 0.51)
    const d = () => emit(-1, 1, 1, 0.65, 0.311, 0.581)
    a()
    b()
    c()
    c()
    d()
    a()
    const stripe = (u: number, v: number) => emit(u, v, 1, 0.855, 0.426, 0.141)
    stripe(-0.783, 0.014)
    stripe(-0.486, 0.014)
    stripe(0.52, 1)
    stripe(0.521, 1)
    stripe(0.206, 1)
    stripe(-0.783, 0.014)
    stripe(0.542, 1)
    stripe(-0.447, 0.015)
    stripe(0.665, 1)
  }

  mount(parent: T.Group) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.colors, 4))
    const material = new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
      forceSinglePass: true,
    })
    const mesh = new T.Mesh(g, material)
    mesh.name = '车窗映霞'
    parent.add(mesh)
  }
}

function undercarriage(b: Workshop) {
  underframe(b, left, right)
  for (const x of coachPivots) bogie(b, x)
  b.box([-3.362, -0.371, 0], [3.879, 0.461, 1.834], graphite)
  for (const sign of [-1, 1]) {
    b.rod([-6.578, -0.508, sign * 0.974], [-4.726, -0.508, sign * 0.974], 0.172, dark, 9)
    b.rod([-6.428, -0.498, sign * 0.974], [-6.334, -0.498, sign * 0.974], 0.193, brass, 9)
    b.rod([-4.876, -0.498, sign * 0.974], [-4.785, -0.498, sign * 0.974], 0.193, brass, 9)
    b.box([0, -0.133, sign * 1.434], [1.804, 0.1, 0.306], dark)
    b.box([0, -0.392, sign * 1.447], [1.803, 0.077, 0.287], 0x654333)
    for (const u of [-0.767, 0.767]) b.box([u, -0.236, sign * 1.429], [0.072, 0.355, 0.127], graphite)
  }
}

function panels(b: Workshop, x1: number, x2: number, sign: number) {
  const z = sign * wall
  // 两层车漆共用同一圈腰线，在 0.845 米处连续换色，内侧不重复封口。
  const rim = (y: number): Point[] => [
    [x1, y, z - 0.0635],
    [x2, y, z - 0.0635],
    [x2, y, z + 0.0635],
    [x1, y, z + 0.0635],
  ]
  const bottom = rim(-0.024),
    waist = rim(0.845),
    top = rim(1.017)
  b.band(bottom, waist, teal, 0.91, 1)
  b.band(waist, top, cream, 0.91, 1)
  b.cap(top, cream)
  b.cap(bottom.reverse(), teal, 0.78)
  stripe(b, x1, x2, 2.251, z, 0.281, 0.127, deep)
  // 装饰压条在门框、车体接头前各让出几毫米收口，开门时端面不会闪烁。
  stripe(b, x1 + 0.004, x2 - 0.004, 2.167, z + sign * 0.07, 0.036, 0.027, gold)
  stripe(b, x1 + 0.004, x2 - 0.004, 0.816, z + sign * 0.067, 0.027, 0.033, gold)
  stripe(b, x1 + 0.004, x2 - 0.004, 0.963, z + sign * 0.067, 0.094, 0.048, parchment)
  stripe(b, x1 + 0.006, x2 - 0.006, 0.097, z + sign * 0.072, 0.103, 0.065, deep)
  stripe(b, x1 + 0.004, x2 - 0.004, 0.179, z + sign * 0.088, 0.024, 0.033, brass)
  stripe(b, x1 + 0.003, x2 - 0.003, 0.446, z - sign * 0.081, 0.742, 0.032, 0x864528)
  stripe(b, x1 + 0.006, x2 - 0.006, 0.81, z - sign * 0.094, 0.063, 0.087, 0xdb8555)
  let prev = x1
  const support = (from: number, to: number) => {
    stripe(b, from, to, 1.56375, z, 1.0935, 0.127, enamel)
    stripe(b, from + 0.004, to - 0.004, 1.57, z - sign * 0.072, 1.11, 0.029, 0xce804c)
  }
  for (const x of paneCenters) {
    if (x <= x1 || x >= x2) continue
    support(prev, x - paneHalf)
    prev = x + paneHalf
    const front = sideZ * sign
    b.box([x, 0.472, front - 0.003 * sign], [1.417, 0.482, 0.042], deep)
    b.box([x, 0.474, front + 0.018 * sign], [1.337, 0.411, 0.023], teal)
    for (const edge of [-1, 1]) {
      b.box([x + edge * 0.642, 1.565, front - sign * 0.042], [0.103, 1.157, 0.159], deep)
      b.box([x + edge * 0.581, 1.565, front - sign * 0.063], [0.033, 1.141, 0.068], brass)
      b.box([x + edge * 0.592, 0.472, front + sign * 0.032], [0.024, 0.289, 0.014], turquoise)
      b.rod([x + edge * 0.737, 0.788, z], [x + edge * 0.737, 0.788, front + 0.021 * sign], 0.018, brass, 5)
    }
    for (const y of [1.043, 1.897, 2.115]) {
      b.box([x, y, front - 0.042 * sign], [1.221, y === 1.897 ? 0.061 : 0.084, 0.14], deep)
      b.box([x, y + 0.027, front + 0.033 * sign], [1.187, 0.018, 0.022], y === 1.043 ? cream : brass)
    }
    b.lit(() => b.box([x, 2.017, front - sign * 0.129], [1.142, 0.181, 0.013], sign === 1 ? 0xffb653 : 0xffab49))
    for (const u of [-0.262, 0.262]) b.box([x + u, 2.014, front - sign * 0.063], [0.034, 0.179, 0.058], brass)
  }
  support(prev, x2)
}

function trimFront(b: Workshop, primary: boolean) {
  const x = jamb
  const z = sideZ
  for (const sign of [-1, 1]) {
    b.box([sign * x, 1.142, z - 0.067], [0.107, 2.326, 0.203], deep)
    b.box([sign * (x - 0.039), 1.142, z - 0.093], [0.046, 2.294, 0.206], 0xffba57)
    b.box([sign * (x + 0.513), 1.613, z - 0.011], [0.722, 0.88, 0.025], 0x105053)
    b.box([sign * (x + 0.512), 1.613, z + 0.008], [0.658, 0.818, 0.022], enamel)
    // 门框内侧的黄铜扶手，开门后仍然留在车身上。
    b.rope(
      [
        [sign * 0.827, 0.494, 1.306],
        [sign * 0.753, 0.569, 1.215],
        [sign * 0.753, 1.483, 1.215],
        [sign * 0.823, 1.531, 1.307],
      ],
      0.022,
      gold,
      6
    )
    b.lit(() => b.box([sign * 0.787, 1.16, 1.132], [0.025, 2.139, 0.062], 0xffc167))
    for (const y of [0.392, 0.646, 1.824]) b.rod([sign * 0.828, y, 1.369], [sign * 0.828, y, 1.481], 0.024, brass, 6)
  }
  b.box([0, 2.331, z - 0.051], [1.77, 0.142, 0.172], deep)
  b.box([0, 2.321, z + 0.047], [3.827, 0.078, 0.152], dark)
  b.box([0, 2.356, z + 0.124], [3.811, 0.03, 0.052], brass)
  b.lit(() => b.box([0, 2.256, z + 0.032], [1.594, 0.038, 0.131], 0xffdb94))
  b.box([0, 0.015, 1.422], [1.706, 0.029, 0.309], brass)
  b.box([-1.381, 1.631, z + 0.035], [0.516, 0.441, 0.048], brass, 0.021)
  b.box([-1.381, 1.631, z + 0.061], [0.458, 0.399, 0.035], dark)
  label(
    b,
    [-1.381, 1.631, z + 0.084],
    0,
    0.432,
    0.337,
    primary ? '七号车厢' : '六号车厢',
    (ctx, w, h) => {
      ctx.fillStyle = '#1b282d'
      ctx.fillRect(0, 0, w, h)
      ctx.fillStyle = ctx.strokeStyle = '#ffeeaf'
      ctx.font = 'bold ' + Math.floor(h * 0.862) + 'px ' + printFont
      ctx.lineWidth = h * 0.017
      const text = primary ? '七' : '六'
      ctx.strokeText(text, w * 0.506, h * 0.557)
      ctx.fillText(text, w * 0.506, h * 0.557)
    },
    true
  )
  b.at([1.373, 1.622, z + 0.023], 0, () => {
    b.rod([0, 0, 0], [0, 0, 0.031], 0.284, brass, 16)
    b.rod([0, 0, 0.03], [0, 0, 0.049], 0.252, deep, 16)
    b.shade(1.69, () => shell(b, [0, -0.028, 0.051], 0.321))
  })
}

/** 对面是一扇窄窗，车体线条绕过窗框后接回两侧。 */
function rearWindow(b: Workshop) {
  const z = -sideZ
  b.box([0, 1.151, z + 0.031], [1.71, 2.373, 0.056], teal)
  b.box([0, 1.553, z + 0.011], [1.708, 1.134, 0.039], enamel)
  b.box([0, 0.903, z - 0.005], [1.715, 0.191, 0.04], cream)
  b.box([0, 0.964, z - 0.027], [1.711, 0.094, 0.016], parchment)
  b.box([0, 0.816, z - 0.026], [1.711, 0.027, 0.021], gold)
  b.box([0, 2.26, z + 0.003], [1.704, 0.239, 0.049], deep)
  for (const y of [0.174, 2.167]) b.box([0, y, z - 0.03], [1.713, 0.034, 0.021], brass)
  b.box([0, 0.477, z - 0.014], [1.471, 0.462, 0.043], deep)
  b.box([0, 0.477, z - 0.037], [1.412, 0.395, 0.027], teal)
  b.box([0, 1.575, z - 0.019], [1.456, 1.112, 0.056], deep)
  b.lit(() => b.box([0, 1.571, z - 0.051], [1.346, 0.987, 0.021], 0xf2a952))
  for (const u of [-0.672, 0, 0.672]) b.box([u, 1.588, z - 0.073], [0.048, 0.996, 0.036], brass)
  b.box([0, 1.897, z - 0.069], [1.389, 0.062, 0.043], dark)
  b.box([0, 1.041, z - 0.063], [1.483, 0.051, 0.092], brass)
}

/** 从门内回望月台时，两边是镶铜的木护墙和搪瓷号牌。 */
function vestibule(b: Workshop, primary: boolean) {
  for (const sign of [-1, 1]) {
    const x = 1.378 * sign
    b.box([x, 1.534, 1.298], [0.998, 1.494, 0.048], 0x7e452a)
    b.box([x, 1.516, 1.267], [0.866, 1.247, 0.041], 0xac6239)
    b.box([x, 1.527, 1.241], [0.755, 1.102, 0.023], 0x914b2c)
    for (const edge of [-1, 1]) {
      b.box([x + edge * 0.421, 1.52, 1.235], [0.021, 1.241, 0.04], brass)
      b.box([x + edge * 0.463, 1.208, 1.273], [0.07, 2.361, 0.084], 0x69331e)
    }
    b.box([x, 0.823, 1.218], [0.928, 0.073, 0.138], 0x643522)
    b.box([x, 0.867, 1.218], [0.943, 0.024, 0.139], brass)
    b.box([x, 0.444, 1.282], [0.989, 0.649, 0.021], 0x7e452a)
    b.box([x, 0.421, 1.264], [0.831, 0.502, 0.018], 0x69311f)
    b.box([x, 0.422, 1.251], [0.763, 0.441, 0.019], 0x904727)
    b.box([x, 2.219, 1.243], [0.961, 0.113, 0.107], brass)
    b.rod([x, 1.708, 1.252], [x, 1.708, 1.213], 0.286, 0x633520, 20)
    b.rod([x, 1.708, 1.213], [x, 1.708, 1.185], 0.247, brass, 20)
    b.rod([x, 1.708, 1.185], [x, 1.708, 1.162], 0.223, deep, 20)
    if (sign > 0) {
      b.at([x, 1.673, 1.159], pi, () => shell(b, [0, 0, 0], 0.297))
    } else if (primary) {
      label(
        b,
        [x, 1.708, 1.157],
        pi,
        0.298,
        0.298,
        '七号车厢内牌',
        (ctx, w, h) => {
          ctx.fillStyle = ctx.strokeStyle = '#ffd680'
          ctx.font = 'bold ' + Math.round(h * 0.94) + 'px ' + printFont
          ctx.lineWidth = 6
          ctx.strokeText('七', w / 2, h * 0.551)
          ctx.fillText('七', w / 2, h * 0.551)
        },
        true
      )
    } else {
      b.at([x, 1.718, 1.16], pi, () => shell(b, [0, 0, 0], 0.284))
    }
    b.rope(
      [
        [x - 0.275, 1.142, 1.232],
        [x - 0.275, 1.142, 1.134],
        [x + 0.275, 1.142, 1.134],
        [x + 0.275, 1.142, 1.232],
      ],
      0.024,
      brass,
      7
    )
  }
  b.box([0, 2.242, 1.351], [1.818, 0.121, 0.205], 0x6a362d)
  b.box([0, 2.291, 1.244], [1.813, 0.024, 0.042], brass)
  b.lit(() => b.box([0, 2.228, 1.238], [1.422, 0.046, 0.033], 0xf2b962))
}

/** 一侧车窗在制动时被人从下方推起，停稳后保持微开。 */
function slidingWindow() {
  const sash = new Workshop('问路的车窗', 4416)
  sash.box([0, 0, 0], [1.133, 0.051, 0.048], 0x784226)
  sash.box([0, 0.024, 0.027], [1.106, 0.018, 0.021], gold)
  sash.box([0, 0.047, -0.033], [0.183, 0.068, 0.039], brass, 0.014)
  for (const sign of [-1, 1]) sash.box([sign * 0.551, 0.219, 0], [0.028, 0.441, 0.042], brass)
  sash.box([0, 0.432, 0], [1.113, 0.026, 0.036], brass)
  const glass = new Glazing()
  glass.add(0, 0.002, 0.545, 0.003, 0.429, 1.031)
  glass.mount(sash.root)
  return sash.finish().root
}

function interior(b: Workshop, primary: boolean) {
  const pitch = (right - left) / 58
  for (let i = 0; i < 58; i++) {
    const x = left + (i + 0.5) * pitch
    b.box([x, floorY - 0.017, 0], [pitch - 0.005, 0.034, 2.683], b.pick(timber))
  }
  for (const sign of [-1, 1]) {
    b.box([-3.39, 2.127, 0.981 * sign], [13.988, 0.066, 0.406], 0x91482d)
    b.rod([-10.519, 2.213, sign * 0.764], [3.696, 2.213, sign * 0.764], 0.023, gold)
  }
  b.box([-3.394, 2.395, 0], [14.485, 0.117, 2.701], 0xc98e5d)
  const seat = (x: number, z: number, side: number) => {
    b.at([x, floorY, z], side < 0 ? pi : 0, () => {
      b.box([0, 0.248, 0], [0.514, 0.291, 0.799], 0x5c3732)
      b.box([0, 0.431, 0], [0.625, 0.14, 0.825], b.pick(cushion), 0.057)
      b.at(
        [-0.279, 0.808, 0],
        0,
        () => {
          b.box([0, 0, 0], [0.138, 0.857, 0.818], 0x8e4731, 0.057)
          b.box([0, 0.353, 0], [0.157, 0.217, 0.539], 0xfbdca0, 0.021)
          b.box([0, -0.218, 0], [0.156, 0.032, 0.831], 0xbe652f)
        },
        0,
        0.079
      )
      for (const k of [-1, 1]) {
        b.box([0.038, 0.577, 0.429 * k], [0.511, 0.039, 0.068], 0x6a362d)
        b.rod([0.208, 0.148, k * 0.43], [0.208, 0.574, k * 0.43], 0.018, brass)
      }
    })
  }
  for (const x of paneCenters) {
    for (const k of [-1, 1]) {
      seat(x - 0.412, k * 0.889, 1)
      seat(x + 0.412, k * 0.889, -1)
      b.rod([x, 2.111, k * 1.146], [x, 2.332, k * 1.146], 0.023, brass)
      // 厚帘束起，车窗保留可望穿的间隙。
      for (const sign of [-1, 1]) {
        const p = (t: number, h: number, u: number): Point => [x + sign * (0.573 - t), h, k * (1.273 - u)]
        const cloth = sign > 0 ? 0xd78048 : 0xbb6136
        b.quad(p(0, 1.043, 0.02), p(0.177, 1.046, 0.078), p(0.092, 1.39, 0.052), p(0, 1.43, 0.002), cloth)
        b.quad(
          p(0, 1.43, 0.002),
          p(0.092, 1.39, 0.052),
          p(0.296, 2.05, 0.088),
          p(0, 2.07, 0.011),
          cloth,
          0.972,
          0.618
        )
        b.tri(p(0.039, 1.404, 0.051), p(0.191, 2.056, 0.151), p(0.109, 2.06, 0.093), 0xe59a57)
        b.box(p(0.04, 1.401, 0.071), [0.116, 0.048, 0.04], gold)
      }
    }
    b.rod([x, 1.998, 0], [x, 2.344, 0], 0.026, brass, 6)
    b.lathe(
      [x, 1.97, 0],
      [
        [0, 0.157],
        [0.086, 0.088],
        [0.139, 0.041],
      ],
      brass,
      9
    )
    b.lit(() =>
      b.lathe(
        [x, 1.911, 0],
        [
          [-0.084, 0.041],
          [-0.048, 0.132],
          [0.016, 0.149],
          [0.092, 0.132],
        ],
        glowWhite,
        9
      )
    )
  }
  b.box([0, 0.041, 0.089], [1.513, 0.009, 2.364], 0x9b462d)
  for (const sign of [-1, 1]) b.box([0.68 * sign, 0.048, 0.078], [0.027, 0.007, 2.31], 0xf3b670)
  b.box([0, 1.139, -1.338], [1.78, 2.259, 0.171], 0x945036)
  b.box([0, 1.391, -1.235], [1.454, 1.416, 0.087], 0x532e2b)
  b.lit(() => b.box([0, 1.4, -1.181], [1.327, 1.263, 0.029], 0xf9b565))
  b.box([0, 1.401, -1.148], [0.064, 1.279, 0.077], 0xa15432)
  b.box([0, 1.61, -1.149], [1.325, 0.047, 0.083], 0xab673a)
  b.box([0, 0.761, -1.145], [1.541, 0.081, 0.144], 0x663428)
  b.box([0, 0.339, -1.208], [1.405, 0.429, 0.077], 0x773b2d)
  b.rod([-0.803, 0.97, -1.065], [0.803, 0.97, -1.065], 0.023, brass, 7)
  b.lit(() => b.box([0, 2.273, -0.045], [1.36, 0.069, 0.526], 0xffdc83))
  if (primary) {
    b.glow([0, 1.79, -0.951], 0xff9f42, 3.675, 1.113)
    b.glow([0, 2.113, 1.398], 0xffa53a, 2.419, 0.814)
    for (const x of [-4.298, -2.605, 2.657]) b.glow([x, 1.907, 0.23], 0xff9d46, 1.968, 0.761)
    // 两件小行李暗示有人提前留好了位置。中间过道完全净空。
    b.at([-1.263, 0.039, -0.752], 0.129, () => {
      b.box([0, 0.292, 0], [0.621, 0.566, 0.396], 0x784226, 0.039)
      b.box([0, 0.516, 0], [0.637, 0.066, 0.408], 0xa36238)
      for (const i of [-1, 1]) b.box([i * 0.163, 0.296, 0], [0.037, 0.576, 0.411], 0xc78e50)
      b.rope(
        [
          [-0.14, 0.578, 0],
          [-0.089, 0.666, 0],
          [0.089, 0.666, 0],
          [0.14, 0.578, 0],
        ],
        0.02,
        dark
      )
      b.box([0.211, 0.591, 0.031], [0.192, 0.035, 0.21], red)
    })
  }
}

function endFaces(b: Workshop) {
  for (const x of [left, right]) {
    const outward = x < 0 ? -1 : 1
    b.box([x, 1.163, 0], [0.117, 2.419, 2.824], deep)
    b.box([x - outward * 0.088, 1.192, 0], [0.073, 2.231, 2.619], 0x925332)
    b.box([x - outward * 0.133, 1.172, 0], [0.038, 2.217, 0.906], 0x613326)
    b.lit(() => b.box([x - outward * 0.163, 1.527, 0], [0.028, 0.793, 0.576], lensGold))
    for (let i = 0; i < 4; i++)
      b.box(
        [x + outward * (0.103 + 0.067 * i), 1.096, 0],
        [0.056, 2.279 - 0.034 * (i % 2), 1.286 + 0.061 * (i % 2)],
        i % 2 ? graphite : dark
      )
    for (const sign of [-1, 1]) {
      b.box([x, 1.169, sign * 1.42], [0.141, 2.384, 0.101], teal)
      b.rod([x, 0.594, 1.43 * sign], [x, 0.594, 1.513 * sign], 0.052, brass)
    }
  }
}

function tailLamps(b: Workshop) {
  const u = left - 0.112
  for (const sign of [-1, 1]) {
    const z = sign * 1.032
    b.rod([u + 0.062, 0.628, z], [u - 0.097, 0.628, z], 0.154, graphite, 10)
    b.rod([u - 0.093, 0.628, z], [u - 0.117, 0.628, z], 0.159, brass, 10)
    b.lit(() => b.rod([u - 0.111, 0.628, z], [u - 0.153, 0.628, z], 0.127, 0xff5233, 10, 0.097))
    b.glow([u - 0.179, 0.628, z], 0xff421b, 1.311, 1.013)
    b.box([u, 1.675, z], [0.061, 0.805, 0.512], brass)
    b.lit(() => b.box([u - 0.037, 1.675, z], [0.022, 0.736, 0.473], 0xffbf57))
    b.box([u - 0.053, 1.834, z], [0.056, 0.048, 0.474], dark)
    b.rope(
      [
        [u, 0.148, sign * 1.31],
        [u - 0.139, 0.216, sign * 1.31],
        [u - 0.139, 1.128, sign * 1.31],
        [u, 1.174, sign * 1.31],
      ],
      0.023,
      brass
    )
  }
  b.box([u - 0.261, 1.162, 0], [0.056, 2.162, 1.271], deep, 0.021)
  b.box([u - 0.297, 1.149, 0], [0.038, 2.031, 1.142], teal)
  b.box([u - 0.322, 1.469, 0], [0.052, 0.907, 0.771], brass)
  b.lit(() => b.box([u - 0.348, 1.469, 0], [0.023, 0.812, 0.689], 0xffb255))
  b.box([u - 0.355, 1.472, 0], [0.034, 0.831, 0.046], dark)
  b.box([u - 0.355, 1.69, 0], [0.034, 0.047, 0.692], dark)
  b.box([u - 0.398, 0.097, 0], [0.288, 0.085, 1.337], dark)
}

function doorLeaf(sign: number) {
  const b = new Workshop(sign < 0 ? '车门·左' : '车门·右', 1914 + sign)
  const w = 0.854
  b.box([0, 0.494, 0], [w, 0.964, 0.081], enamel)
  b.box([0, 2.119, 0], [w, 0.249, 0.081], enamel)
  b.box([0, 0.868, 0.012], [w - 0.006, 0.144, 0.092], cream)
  b.box([0, 0.759, 0.046], [w - 0.008, 0.025, 0.029], gold)
  b.box([0, 0.437, 0.038], [0.656, 0.436, 0.036], deep, 0.017)
  b.box([0, 0.439, 0.064], [0.588, 0.366, 0.027], teal)
  b.box([0, 0.096, 0.047], [w - 0.008, 0.032, 0.036], brass)
  for (const i of [-1, 1]) {
    b.box([0.368 * i, 1.581, 0], [0.114, 1.232, 0.081], enamel)
    b.box([i * 0.311, 1.488, 0.019], [0.033, 1.101, 0.067], brass)
    b.box([i * 0.416, 1.136, 0.033], [0.019, 2.211, 0.046], deep)
  }
  for (const y of [0.977, 1.751, 2.003]) b.box([0, y, 0.031], [0.631, 0.039, 0.049], brass)
  b.lit(() => b.box([0, 1.878, -0.026], [0.593, 0.211, 0.021], 0xfda853))
  const x = sign * -0.35
  b.rod([x, 1.058, 0.034], [x, 1.058, 0.116], 0.025, brass)
  b.rod([x, 1.321, 0.034], [x, 1.321, 0.116], 0.025, brass)
  b.rod([x, 1.058, 0.115], [x, 1.321, 0.115], 0.021, gold)
  const glass = new Glazing()
  glass.add(0, 0.01, 0.308, 0.969, 1.753, 0.857)
  glass.mount(b.root)
  return b.finish()
}

export function passenger(primary: boolean): SetPiece {
  const b = new Workshop(primary ? '归乡列车·七号车厢' : '归乡列车·六号车厢', primary ? 431 : 580)
  undercarriage(b)
  b.shade(1.163, () => {
    for (const sign of [-1, 1]) {
      panels(b, left, -jamb, sign)
      panels(b, jamb, right, sign)
    }
    trimFront(b, primary)
    endFaces(b)
    rearWindow(b)
    if (!primary) tailLamps(b)
  })
  b.shade(1.63, () => {
    interior(b, primary)
    vestibule(b, primary)
  })
  archedRoof(b, left - 0.089, right + 0.087, 2.423, 0.474, 1.577, 0x69716c, 0x6b422c)
  const glass = new Glazing()
  const moving = primary ? slidingWindow() : undefined
  if (moving) b.root.add(moving)
  const sashX = paneCenters[paneCenters.length - 1]
  for (const x of paneCenters) {
    glass.add(x, 1.389, 0.603, primary && x === sashX ? 1.466 : 1.032, 1.912, 0.983)
    glass.add(x, -1.382, 0.61, 1.029, 1.92, 0.842)
  }
  glass.mount(b.root)
  const leaves = [-1, 1].map(doorLeaf)
  b.root.add(leaves[0].root, leaves[1].root)
  const step = new Workshop('踏板', 171)
  step.box([0, 0, 0], [1.658, 0.043, 0.291], 0x886141, 0.014)
  for (let i = 0; i < 3; i++) step.box([0, 0.023, (i - 1) * 0.082], [1.601, 0.008, 0.026], brass)
  const foot = step.finish().root
  b.root.add(foot)
  const structure = b.finish()
  return {
    root: b.root,
    update(elapsed, time) {
      structure.update?.(time, 0.69)
      const op = primary ? openSlidingDoor(elapsed) : 0
      const lift = primary ? smooth(8.99, 9.223, elapsed) : 0
      if (moving) {
        const u = smooth(5.439, 6.293, elapsed) - 0.041 * smooth(6.301, 6.453, elapsed)
        moving.position.set(sashX, 1.069 + 0.387 * u, 1.429)
      }
      leaves.forEach((leaf, i) => {
        const sign = i ? 1 : -1
        leaf.root.position.set(sign * (0.428 + 0.929 * op), 0, 1.547 + 0.083 * lift)
        leaf.update?.(time, 0.67)
      })
      foot.position.set(0, -0.092 + 0.104 * lift, 1.267 + 0.334 * lift)
    },
  }
}
